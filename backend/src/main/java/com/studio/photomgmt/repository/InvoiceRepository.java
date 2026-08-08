package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Invoice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByOrderId(Long orderId);

    Page<Invoice> findByStudioIdOrderByInvoiceDateDesc(Long studioId, Pageable pageable);

    long countByStudioId(Long studioId);
}
