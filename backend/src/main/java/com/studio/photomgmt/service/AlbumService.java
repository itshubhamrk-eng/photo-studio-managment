package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.AlbumDto;
import com.studio.photomgmt.entity.Album;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.AlbumRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Transactional
public class AlbumService {

    private final AlbumRepository albumRepository;
    private final TenantContext tenant;
    private final WorkflowService workflowService;

    @Transactional(readOnly = true)
    public PageResponse<AlbumDto.Response> getAll(int page, int size, Album.AlbumStatus status) {
        var pageable = PageRequest.of(page, size, Sort.by("id").descending());
        Long studioId = tenant.resolveStudio(null);

        var pageData = (studioId != null)
            ? (status != null
                ? albumRepository.findByOrder_Studio_IdAndStatus(studioId, status, pageable)
                : albumRepository.findByOrder_Studio_Id(studioId, pageable))
            : (status != null
                ? albumRepository.findByStatus(status, pageable)
                : albumRepository.findAll(pageable));

        return PageResponse.from(pageData.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public AlbumDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    @Transactional(readOnly = true)
    public AlbumDto.Response getByOrderId(Long orderId) {
        Album album = albumRepository.findByOrderId(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Album for order", orderId));
        enforceStudio(album.getOrder().getStudio().getId());
        return toResponse(album);
    }

    public AlbumDto.Response update(Long id, AlbumDto.UpdateRequest request) {
        Album album = findById(id);

        if (request.getAlbumSize() != null) album.setAlbumSize(request.getAlbumSize());
        if (request.getTotalSheets() != null) album.setTotalSheets(request.getTotalSheets());
        if (request.getTotalPhotos() != null) album.setTotalPhotos(request.getTotalPhotos());
        if (request.getPrintingCost() != null) album.setPrintingCost(request.getPrintingCost());
        if (request.getVendorName() != null) album.setVendorName(request.getVendorName());
        if (request.getVendorContact() != null) album.setVendorContact(request.getVendorContact());
        if (request.getTrackingNumber() != null) album.setTrackingNumber(request.getTrackingNumber());
        if (request.getNotes() != null) album.setNotes(request.getNotes());
        if (request.getAlbumType() != null) album.setAlbumType(request.getAlbumType());
        if (request.getExpectedDeliveryDate() != null) album.setExpectedDeliveryDate(request.getExpectedDeliveryDate());

        if (request.getStatus() != null) {
            album.setStatus(request.getStatus());
            if (request.getStatus() == Album.AlbumStatus.SENT_FOR_PRINTING && album.getSentForPrintingDate() == null) {
                album.setSentForPrintingDate(LocalDate.now());
            }
            if (request.getStatus() == Album.AlbumStatus.DELIVERED && album.getActualDeliveryDate() == null) {
                album.setActualDeliveryDate(LocalDate.now());
            }
            if (request.getStatus().compareTo(Album.AlbumStatus.SENT_FOR_PRINTING) >= 0) {
                workflowService.onAlbumSentForPrinting(album.getOrder().getId());
            }
        }
        if (request.getSentForPrintingDate() != null) album.setSentForPrintingDate(request.getSentForPrintingDate());
        if (request.getActualDeliveryDate() != null) album.setActualDeliveryDate(request.getActualDeliveryDate());

        return toResponse(albumRepository.save(album));
    }

    @Transactional(readOnly = true)
    public AlbumDto.StatsResponse getStats() {
        Long studioId = tenant.resolveStudio(null);
        AlbumDto.StatsResponse stats = new AlbumDto.StatsResponse();
        stats.setDesigning(countByStatus(studioId, Album.AlbumStatus.PENDING) + countByStatus(studioId, Album.AlbumStatus.DESIGNING));
        stats.setSentForPrinting(countByStatus(studioId, Album.AlbumStatus.SENT_FOR_PRINTING) + countByStatus(studioId, Album.AlbumStatus.PRINTING));
        stats.setReadyToDeliver(countByStatus(studioId, Album.AlbumStatus.READY));
        stats.setDelivered(countByStatus(studioId, Album.AlbumStatus.DELIVERED));
        return stats;
    }

    private long countByStatus(Long studioId, Album.AlbumStatus status) {
        return studioId != null
            ? albumRepository.countByOrder_Studio_IdAndStatus(studioId, status)
            : albumRepository.countByStatus(status);
    }

    private Album findById(Long id) {
        Album album = albumRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Album", id));
        enforceStudio(album.getOrder().getStudio().getId());
        return album;
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to album from another studio");
            }
        }
    }

    private AlbumDto.Response toResponse(Album a) {
        AlbumDto.Response r = new AlbumDto.Response();
        r.setId(a.getId());
        r.setOrderId(a.getOrder().getId());
        r.setOrderNumber(a.getOrder().getOrderNumber());
        r.setClientName(a.getOrder().getClient().getName());
        r.setEventType(a.getOrder().getEventType());
        r.setEventDate(a.getOrder().getEventDate());
        r.setAlbumSize(a.getAlbumSize());
        r.setTotalSheets(a.getTotalSheets());
        r.setTotalPhotos(a.getTotalPhotos());
        r.setPrintingCost(a.getPrintingCost());
        r.setVendorName(a.getVendorName());
        r.setVendorContact(a.getVendorContact());
        r.setStatus(a.getStatus());
        r.setSentForPrintingDate(a.getSentForPrintingDate());
        r.setExpectedDeliveryDate(a.getExpectedDeliveryDate());
        r.setActualDeliveryDate(a.getActualDeliveryDate());
        r.setTrackingNumber(a.getTrackingNumber());
        r.setNotes(a.getNotes());
        r.setAlbumType(a.getAlbumType());
        r.setCreatedAt(a.getCreatedAt());
        return r;
    }
}
