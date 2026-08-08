package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.HighlightReelDto;
import com.studio.photomgmt.entity.HighlightReel;
import com.studio.photomgmt.entity.MusicTrack;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.entity.VideoClip;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.HighlightReelRepository;
import com.studio.photomgmt.repository.MusicTrackRepository;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.repository.VideoClipRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Request-scoped orchestration: validates, creates the {@link HighlightReel} row, and
 * hands off to {@link HighlightReelJobRunner} for the actual (long-running) ffmpeg work.
 * The job is only triggered after this transaction commits (via
 * {@link TransactionSynchronizationManager}) so the async worker never races the INSERT.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class HighlightReelService {

    private final HighlightReelRepository highlightReelRepository;
    private final VideoClipRepository videoClipRepository;
    private final MusicTrackRepository musicTrackRepository;
    private final OrderRepository orderRepository;
    private final PhotoRepository photoRepository;
    private final TenantContext tenant;
    private final HighlightReelJobRunner jobRunner;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    public HighlightReelDto.Response generate(Long orderId, HighlightReelDto.GenerateRequest request) {
        Order order = requireOrder(orderId);

        List<VideoClip> clips = (request.getVideoClipIds() != null && !request.getVideoClipIds().isEmpty())
            ? videoClipRepository.findByIdInOrderByCreatedAtAsc(request.getVideoClipIds())
            : videoClipRepository.findByOrderIdOrderByCreatedAtAsc(orderId);
        List<Long> clipIds = clips.stream().map(VideoClip::getId).collect(Collectors.toList());

        // Client-selected gallery photos are automatically woven in as Ken-Burns segments alongside video highlights.
        List<Photo> selectedPhotos = photoRepository.findByOrderIdAndSelectedByClientTrue(orderId);
        List<Long> photoIds = selectedPhotos.stream().map(Photo::getId).collect(Collectors.toList());

        if (clips.isEmpty() && photoIds.isEmpty()) {
            throw new BusinessException("Upload video clips or select photos in the gallery before generating a reel");
        }

        MusicTrack musicTrack = null;
        if (request.getMusicTrackId() != null) {
            musicTrack = musicTrackRepository.findById(request.getMusicTrackId())
                .orElseThrow(() -> new ResourceNotFoundException("Music track", request.getMusicTrackId()));
            enforceStudio(musicTrack.getStudio().getId());
        }

        User requestedBy = tenant.currentUser();

        HighlightReel reel = HighlightReel.builder()
            .order(order)
            .status(HighlightReel.ReelStatus.QUEUED)
            .targetDurationSeconds(request.getTargetDurationSeconds())
            .musicTrack(musicTrack)
            .requestedBy(requestedBy)
            .build();
        reel = highlightReelRepository.save(reel);

        Long reelId = reel.getId();
        Long musicTrackId = request.getMusicTrackId();
        Long requestedByUserId = requestedBy.getId();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                jobRunner.processReel(reelId, orderId, clipIds, photoIds, musicTrackId, requestedByUserId);
            }
        });

        return toResponse(reel);
    }

    @Transactional(readOnly = true)
    public List<HighlightReelDto.Response> getHistory(Long orderId) {
        requireOrder(orderId);
        return highlightReelRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
            .map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public HighlightReelDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    public void delete(Long id) {
        HighlightReel reel = findById(id);
        if (reel.getOutputFilePath() != null) {
            try {
                Files.deleteIfExists(Paths.get(basePath, reel.getOutputFilePath()));
            } catch (Exception ignored) {}
        }
        highlightReelRepository.delete(reel);
    }

    private HighlightReel findById(Long id) {
        HighlightReel reel = highlightReelRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Highlight reel", id));
        enforceStudio(reel.getOrder().getStudio().getId());
        return reel;
    }

    private Order requireOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        enforceStudio(order.getStudio().getId());
        return order;
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to resource from another studio");
            }
        }
    }

    private HighlightReelDto.Response toResponse(HighlightReel r) {
        HighlightReelDto.Response dto = new HighlightReelDto.Response();
        dto.setId(r.getId());
        dto.setOrderId(r.getOrder().getId());
        dto.setStatus(r.getStatus());
        dto.setTargetDurationSeconds(r.getTargetDurationSeconds());
        if (r.getMusicTrack() != null) {
            dto.setMusicTrackId(r.getMusicTrack().getId());
            dto.setMusicTrackName(r.getMusicTrack().getTrackName());
        }
        dto.setOutputUrl(r.getOutputFilePath() != null ? "/api/files/" + r.getOutputFilePath() : null);
        dto.setActualDurationSeconds(r.getActualDurationSeconds());
        dto.setErrorMessage(r.getErrorMessage());
        dto.setCreatedAt(r.getCreatedAt());
        dto.setCompletedAt(r.getCompletedAt());
        return dto;
    }
}
