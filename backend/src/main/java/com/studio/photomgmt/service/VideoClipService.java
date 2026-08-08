package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.VideoClipDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.VideoClip;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.VideoClipRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.FfmpegUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class VideoClipService {

    private static final Set<String> ALLOWED_EXTENSIONS =
        Set.of(".mp4", ".mov", ".avi", ".mkv", ".webm");

    private final VideoClipRepository videoClipRepository;
    private final OrderRepository orderRepository;
    private final TenantContext tenant;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    public VideoClipDto.UploadResponse uploadClips(Long orderId, List<MultipartFile> files) {
        Order order = requireOrder(orderId);

        int uploaded = 0, failed = 0;
        List<VideoClipDto.Response> clips = new ArrayList<>();
        List<String> errors = new ArrayList<>();

        for (MultipartFile file : files) {
            try {
                clips.add(saveClip(order, file));
                uploaded++;
            } catch (Exception e) {
                log.error("Failed to upload {}: {}", file.getOriginalFilename(), e.getMessage());
                errors.add(file.getOriginalFilename() + ": " + e.getMessage());
                failed++;
            }
        }

        VideoClipDto.UploadResponse result = new VideoClipDto.UploadResponse();
        result.setUploaded(uploaded);
        result.setFailed(failed);
        result.setClips(clips);
        result.setErrors(errors);
        return result;
    }

    private VideoClipDto.Response saveClip(Order order, MultipartFile file) throws IOException {
        String originalName = StringUtils.cleanPath(
            Objects.requireNonNull(file.getOriginalFilename()));
        String ext = originalName.substring(originalName.lastIndexOf('.')).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BusinessException("Unsupported video format: " + ext);
        }
        String uniqueName = UUID.randomUUID() + ext;

        String folderPath = buildFolderPath(order);
        Path targetDir = Paths.get(basePath, folderPath);
        Files.createDirectories(targetDir);

        Path targetPath = targetDir.resolve(uniqueName);
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        String storedFilePath = folderPath + "/" + uniqueName;

        VideoClip clip = VideoClip.builder()
            .order(order)
            .fileName(originalName)
            .filePath(storedFilePath)
            .durationSeconds(FfmpegUtil.probeDurationSeconds(targetPath))
            .fileSize(file.getSize())
            .uploadedBy(tenant.currentUsername())
            .build();

        return toResponse(videoClipRepository.save(clip));
    }

    @Transactional(readOnly = true)
    public List<VideoClipDto.Response> getClips(Long orderId) {
        requireOrder(orderId);
        return videoClipRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream()
            .map(this::toResponse).collect(Collectors.toList());
    }

    public void delete(Long clipId) {
        VideoClip clip = videoClipRepository.findById(clipId)
            .orElseThrow(() -> new ResourceNotFoundException("Video clip", clipId));
        enforceOrderOwnership(clip.getOrder());
        try {
            Files.deleteIfExists(Paths.get(basePath, clip.getFilePath()));
        } catch (IOException e) {
            log.warn("Could not delete video file: {}", e.getMessage());
        }
        videoClipRepository.delete(clip);
    }

    private Order requireOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        enforceOrderOwnership(order);
        return order;
    }

    private void enforceOrderOwnership(Order order) {
        if (tenant.isSystemAdmin()) return;
        Long studioId = tenant.studioId();
        if (studioId != null && !studioId.equals(order.getStudio().getId())) {
            throw new SecurityException("Access denied to order from another studio");
        }
    }

    private String buildFolderPath(Order order) {
        int year = order.getEventDate().getYear();
        String clientEvent = order.getClient().getName().replaceAll("\\s+", "_")
            + "_" + order.getEventType().name();
        return year + "/" + clientEvent + "/VIDEO_CLIPS";
    }

    private VideoClipDto.Response toResponse(VideoClip c) {
        VideoClipDto.Response r = new VideoClipDto.Response();
        r.setId(c.getId());
        r.setOrderId(c.getOrder().getId());
        r.setFileName(c.getFileName());
        r.setFileUrl("/api/files/" + c.getFilePath());
        r.setDurationSeconds(c.getDurationSeconds());
        r.setFileSize(c.getFileSize());
        r.setCreatedAt(c.getCreatedAt());
        return r;
    }
}
