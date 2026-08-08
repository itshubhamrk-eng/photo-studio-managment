package com.studio.photomgmt.service;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import com.studio.photomgmt.dto.InvoiceDto;
import com.studio.photomgmt.entity.Client;
import com.studio.photomgmt.entity.Invoice;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.InvoiceRepository;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Year;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Transactional
public class InvoiceService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final BigDecimal DEFAULT_GST_PERCENT = new BigDecimal("18");

    private final InvoiceRepository invoiceRepository;
    private final OrderRepository   orderRepository;
    private final TenantContext     tenant;

    /** Idempotent: returns the existing invoice for the order if one was already generated. */
    public InvoiceDto.Response generate(Long orderId, InvoiceDto.GenerateRequest request) {
        Order order = findOrder(orderId);

        Invoice invoice = invoiceRepository.findByOrderId(orderId).orElse(null);
        if (invoice == null) {
            if (order.getTotalAmount() == null) {
                throw new BusinessException("Order has no total amount set — cannot generate invoice");
            }
            BigDecimal gstPercent = (request != null && request.getGstPercent() != null)
                ? request.getGstPercent() : DEFAULT_GST_PERCENT;

            invoice = buildInvoice(order, gstPercent);
            invoice = invoiceRepository.save(invoice);
        }
        return toResponse(invoice);
    }

    /** Returns null (not a 404) when no invoice has been generated yet — this is a status check, not a strict lookup. */
    @Transactional(readOnly = true)
    public InvoiceDto.Response getByOrder(Long orderId) {
        findOrder(orderId);
        return invoiceRepository.findByOrderId(orderId).map(this::toResponse).orElse(null);
    }

    @Transactional(readOnly = true)
    public PageResponse<InvoiceDto.Response> getAll(int page, int size) {
        Long studioId = tenant.resolveStudio(null);
        Pageable pageable = PageRequest.of(page, size, Sort.by("invoiceDate").descending());
        return PageResponse.from(invoiceRepository.findByStudioIdOrderByInvoiceDateDesc(studioId, pageable)
            .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public byte[] renderPdf(Long orderId) {
        Order order = findOrder(orderId);
        Invoice invoice = invoiceRepository.findByOrderId(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("No invoice generated for this order yet — generate it first"));
        return buildPdf(invoice, order);
    }

    /* - Helpers - */

    private Order findOrder(Long id) {
        Order o = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(o.getStudio().getId())) {
                throw new SecurityException("Access denied to order from another studio");
            }
        }
        return o;
    }

    private Invoice buildInvoice(Order order, BigDecimal gstPercent) {
        Studio studio = order.getStudio();
        Client client = order.getClient();

        BigDecimal taxable = order.getTotalAmount();
        boolean sameState = studio.getState() != null && client.getState() != null
            && studio.getState().trim().equalsIgnoreCase(client.getState().trim());

        BigDecimal taxTotal = taxable.multiply(gstPercent).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal cgst = BigDecimal.ZERO;
        BigDecimal sgst = BigDecimal.ZERO;
        BigDecimal igst = BigDecimal.ZERO;
        if (sameState) {
            cgst = taxTotal.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
            sgst = taxTotal.subtract(cgst);
        } else {
            igst = taxTotal;
        }

        return Invoice.builder()
            .studio(studio)
            .order(order)
            .invoiceNumber(generateInvoiceNumber(studio.getId()))
            .invoiceDate(LocalDate.now())
            .gstPercent(gstPercent)
            .taxableAmount(taxable)
            .cgstAmount(cgst)
            .sgstAmount(sgst)
            .igstAmount(igst)
            .totalAmount(taxable.add(cgst).add(sgst).add(igst))
            .createdBy(tenant.currentUsername())
            .build();
    }

    private String generateInvoiceNumber(Long studioId) {
        long seq = invoiceRepository.countByStudioId(studioId) + 1;
        return "INV-" + studioId + "-" + Year.now().getValue() + "-" + String.format("%04d", seq);
    }

    private InvoiceDto.Response toResponse(Invoice inv) {
        Order order = inv.getOrder();
        InvoiceDto.Response r = new InvoiceDto.Response();
        r.setId(inv.getId());
        r.setOrderId(order.getId());
        r.setOrderNumber(order.getOrderNumber());
        r.setClientName(order.getClient().getName());
        r.setEventType(order.getEventType());
        r.setInvoiceNumber(inv.getInvoiceNumber());
        r.setInvoiceDate(inv.getInvoiceDate());
        r.setGstPercent(inv.getGstPercent());
        r.setTaxableAmount(inv.getTaxableAmount());
        r.setCgstAmount(inv.getCgstAmount());
        r.setSgstAmount(inv.getSgstAmount());
        r.setIgstAmount(inv.getIgstAmount());
        r.setTotalAmount(inv.getTotalAmount());
        r.setCreatedAt(inv.getCreatedAt());
        return r;
    }

    /* - PDF rendering (iText 5 classic API) - */

    private byte[] buildPdf(Invoice inv, Order order) {
        Studio studio = order.getStudio();
        Client client = order.getClient();

        Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont   = new Font(Font.FontFamily.HELVETICA, 18, Font.BOLD);
            Font headingFont = new Font(Font.FontFamily.HELVETICA, 11, Font.BOLD);
            Font normalFont  = new Font(Font.FontFamily.HELVETICA, 10, Font.NORMAL);
            Font smallFont   = new Font(Font.FontFamily.HELVETICA, 8, Font.NORMAL, BaseColor.GRAY);

            Paragraph title = new Paragraph("TAX INVOICE", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            doc.add(title);
            doc.add(Chunk.NEWLINE);

            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{1f, 1f});

            StringBuilder studioBlock = new StringBuilder();
            studioBlock.append(studio.getStudioName()).append("\n");
            if (studio.getAddress() != null) studioBlock.append(studio.getAddress()).append("\n");
            String studioCityLine = joinNonBlank(studio.getCity(), studio.getState());
            if (!studioCityLine.isEmpty()) studioBlock.append(studioCityLine).append("\n");
            studioBlock.append("Mobile: ").append(studio.getMobile()).append("\n");
            studioBlock.append("Email: ").append(studio.getEmail());
            if (studio.getGstNumber() != null && !studio.getGstNumber().isBlank())
                studioBlock.append("\nGSTIN: ").append(studio.getGstNumber());
            if (studio.getPanNumber() != null && !studio.getPanNumber().isBlank())
                studioBlock.append("\nPAN: ").append(studio.getPanNumber());

            PdfPCell fromCell = new PdfPCell(new Paragraph(studioBlock.toString(), normalFont));
            fromCell.setBorder(Rectangle.NO_BORDER);
            header.addCell(fromCell);

            StringBuilder invoiceMeta = new StringBuilder();
            invoiceMeta.append("Invoice No: ").append(inv.getInvoiceNumber()).append("\n");
            invoiceMeta.append("Invoice Date: ").append(inv.getInvoiceDate().format(DATE_FMT)).append("\n");
            invoiceMeta.append("Order No: ").append(order.getOrderNumber()).append("\n");
            invoiceMeta.append("Event Date: ").append(order.getEventDate().format(DATE_FMT));
            PdfPCell metaCell = new PdfPCell(new Paragraph(invoiceMeta.toString(), normalFont));
            metaCell.setBorder(Rectangle.NO_BORDER);
            metaCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            header.addCell(metaCell);

            doc.add(header);
            doc.add(Chunk.NEWLINE);

            Paragraph billToHeading = new Paragraph("Bill To", headingFont);
            doc.add(billToHeading);
            StringBuilder billTo = new StringBuilder();
            billTo.append(client.getName()).append("\n");
            if (client.getAddress() != null) billTo.append(client.getAddress()).append("\n");
            String clientCityLine = joinNonBlank(client.getCity(), client.getState(), client.getPincode());
            if (!clientCityLine.isEmpty()) billTo.append(clientCityLine).append("\n");
            billTo.append("Mobile: ").append(client.getMobile());
            if (client.getEmail() != null && !client.getEmail().isBlank())
                billTo.append("\nEmail: ").append(client.getEmail());
            doc.add(new Paragraph(billTo.toString(), normalFont));
            doc.add(Chunk.NEWLINE);

            PdfPTable items = new PdfPTable(2);
            items.setWidthPercentage(100);
            items.setWidths(new float[]{3f, 1f});
            addHeaderCell(items, "Description", headingFont);
            addHeaderCell(items, "Amount (INR)", headingFont);

            boolean hasPackageName = order.getPackageName() != null && !order.getPackageName().isBlank();
            String eventLine = humanize(order.getEventType().name()) + " — " + order.getEventDate().format(DATE_FMT);
            String fullDescription = hasPackageName ? order.getPackageName() + "\n" + eventLine : eventLine;
            addBodyCell(items, fullDescription, normalFont, Element.ALIGN_LEFT);
            addBodyCell(items, formatAmount(inv.getTaxableAmount()), normalFont, Element.ALIGN_RIGHT);

            doc.add(items);
            doc.add(Chunk.NEWLINE);

            PdfPTable totals = new PdfPTable(2);
            totals.setWidthPercentage(50);
            totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totals.setWidths(new float[]{2f, 1f});

            addTotalsRow(totals, "Taxable Amount", formatAmount(inv.getTaxableAmount()), normalFont);
            if (inv.getCgstAmount().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal half = inv.getGstPercent().divide(new BigDecimal("2"));
                addTotalsRow(totals, "CGST @ " + stripTrailingZeros(half) + "%", formatAmount(inv.getCgstAmount()), normalFont);
                addTotalsRow(totals, "SGST @ " + stripTrailingZeros(half) + "%", formatAmount(inv.getSgstAmount()), normalFont);
            }
            if (inv.getIgstAmount().compareTo(BigDecimal.ZERO) > 0) {
                addTotalsRow(totals, "IGST @ " + stripTrailingZeros(inv.getGstPercent()) + "%", formatAmount(inv.getIgstAmount()), normalFont);
            }
            addTotalsRow(totals, "Total Amount", formatAmount(inv.getTotalAmount()), headingFont);

            BigDecimal advance = order.getAdvanceAmount() != null ? order.getAdvanceAmount() : BigDecimal.ZERO;
            BigDecimal balance = inv.getTotalAmount().subtract(advance);
            addTotalsRow(totals, "Advance Received", formatAmount(advance), normalFont);
            addTotalsRow(totals, "Balance Due", formatAmount(balance), headingFont);

            doc.add(totals);
            doc.add(Chunk.NEWLINE);
            doc.add(Chunk.NEWLINE);

            Paragraph footer = new Paragraph("This is a system-generated invoice and does not require a signature.", smallFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (DocumentException e) {
            throw new BusinessException("Failed to generate invoice PDF: " + e.getMessage());
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new BaseColor(240, 240, 240));
        cell.setPadding(6);
        table.addCell(cell);
    }

    private void addBodyCell(PdfPTable table, String text, Font font, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setPadding(6);
        cell.setHorizontalAlignment(align);
        table.addCell(cell);
    }

    private void addTotalsRow(PdfPTable table, String label, String value, Font font) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, font));
        labelCell.setBorder(Rectangle.NO_BORDER);
        labelCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        labelCell.setPadding(4);
        table.addCell(labelCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(value, font));
        valueCell.setBorder(Rectangle.NO_BORDER);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        valueCell.setPadding(4);
        table.addCell(valueCell);
    }

    private String joinNonBlank(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p != null && !p.isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(p);
            }
        }
        return sb.toString();
    }

    private String formatAmount(BigDecimal amount) {
        // Base Helvetica (WinAnsi) has no glyph for ₹ — it silently drops the character.
        return "INR " + amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String stripTrailingZeros(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    private String humanize(String enumName) {
        String[] words = enumName.split("_");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (sb.length() > 0) sb.append(" ");
            sb.append(w.charAt(0)).append(w.substring(1).toLowerCase());
        }
        return sb.toString();
    }
}
