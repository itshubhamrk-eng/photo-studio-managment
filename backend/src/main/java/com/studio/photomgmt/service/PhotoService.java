package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.PhotoDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PhotoService {

    private final PhotoRepository photoRepository;
    private final OrderRepository orderRepository;
    private final TenantContext   tenant;
    private final PhotoAnalysisService photoAnalysisService;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    @Value("${watermark.text:© Studio}")
    private String watermarkText;

    @Value("${watermark.enabled:true}")
    private boolean watermarkEnabled;

    public PhotoDto.UploadResponse uploadPhotos(Long orderId, Photo.PhotoType type,
                                                 List<MultipartFile> files, String folder) {
        String cleanFolder = normalizeFolder(folder);
        Order order = requireOrder(orderId);

        int uploaded = 0, failed = 0;
        List<PhotoDto.Response> photos = new ArrayList<>();
        List<String> errors = new ArrayList<>();

        for (MultipartFile file : files) {
            try {
                photos.add(savePhoto(order, type, file, cleanFolder));
                uploaded++;
            } catch (Exception e) {
                log.error("Failed to upload {}: {}", file.getOriginalFilename(), e.getMessage());
                errors.add(file.getOriginalFilename() + ": " + e.getMessage());
                failed++;
            }
        }

        if (uploaded > 0) {
            photoAnalysisService.regroupDuplicates(order.getId());
        }

        PhotoDto.UploadResponse result = new PhotoDto.UploadResponse();
        result.setUploaded(uploaded);
        result.setFailed(failed);
        result.setPhotos(photos);
        result.setErrors(errors);
        return result;
    }

    private PhotoDto.Response savePhoto(Order order, Photo.PhotoType type, MultipartFile file, String folder) throws IOException {
        String originalName = StringUtils.cleanPath(
            Objects.requireNonNull(file.getOriginalFilename()));
        String ext        = originalName.substring(originalName.lastIndexOf('.'));
        String uniqueName = UUID.randomUUID() + ext;

        String folderPath = buildFolderPath(order, type);
        Path targetDir    = Paths.get(basePath, folderPath);
        Files.createDirectories(targetDir);

        Path targetPath = targetDir.resolve(uniqueName);
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        String storedFilePath = folderPath + "/" + uniqueName;

        String previewPath = null;
        if (type == Photo.PhotoType.PREVIEW) {
            previewPath = storedFilePath;
        } else if (type == Photo.PhotoType.RAW || type == Photo.PhotoType.EDITED) {
            try {
                previewPath = createThumbnail(targetPath, order, uniqueName);
            } catch (Exception e) {
                log.warn("Thumbnail creation failed for {}: {}", originalName, e.getMessage());
            }
        }

        Photo photo = Photo.builder()
            .order(order)
            .fileName(originalName)
            .filePath(storedFilePath)
            .previewPath(previewPath)
            .photoType(type)
            .folder(folder)
            .fileSize(file.getSize())
            .uploadedBy(tenant.currentUsername())
            .build();

        analyzeIfDecodable(photo, previewPath != null ? previewPath : storedFilePath);

        return toResponse(photoRepository.save(photo));
    }

    /**
     * RAW camera formats (CR2/NEF/ARW…) aren't decodable via Java ImageIO, so analysis is
     * best-effort: it silently no-ops when the stored image can't be read (same fallback used
     * for thumbnail generation).
     */
    private void analyzeIfDecodable(Photo photo, String relativePath) {
        try {
            BufferedImage img = ImageIO.read(Paths.get(basePath, relativePath).toFile());
            if (img != null) photoAnalysisService.analyze(photo, img);
        } catch (Exception e) {
            log.debug("Skipping AI analysis for {}: {}", photo.getFileName(), e.getMessage());
        }
    }

    private String createThumbnail(Path source, Order order, String filename) throws IOException {
        String thumbFolder = buildFolderPath(order, Photo.PhotoType.THUMBNAIL);
        Path thumbDir      = Paths.get(basePath, thumbFolder);
        Files.createDirectories(thumbDir);
        Path thumbPath = thumbDir.resolve(filename);

        Thumbnails.of(source.toFile())
            .size(400, 300)
            .keepAspectRatio(true)
            .outputQuality(0.7)
            .toFile(thumbPath.toFile());

        return thumbFolder + "/" + filename;
    }

    @Transactional(readOnly = true)
    public List<PhotoDto.Response> getPhotos(Long orderId, Photo.PhotoType type) {
        requireOrder(orderId);
        List<Photo> photos = type != null
            ? photoRepository.findByOrderIdAndPhotoType(orderId, type)
            : photoRepository.findByOrderId(orderId);
        return photos.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public void updateClientSelection(Long orderId, PhotoDto.SelectionRequest request) {
        requireOrder(orderId);
        List<Photo> previews = photoRepository.findByOrderIdAndPhotoType(
            orderId, Photo.PhotoType.PREVIEW);

        Set<Long> selectedIds = new HashSet<>(request.getSelectedPhotoIds());
        Set<Long> albumIds    = request.getAlbumPhotoIds() != null
            ? new HashSet<>(request.getAlbumPhotoIds())
            : Collections.emptySet();

        int order = 1;
        for (Photo photo : previews) {
            photo.setSelectedByClient(selectedIds.contains(photo.getId()));
            photo.setMarkedForAlbum(albumIds.contains(photo.getId()));
            if (selectedIds.contains(photo.getId())) {
                photo.setSelectionOrder(order++);
            }
        }
        photoRepository.saveAll(previews);
    }

    public void addComment(Long orderId, PhotoDto.CommentRequest request) {
        requireOrder(orderId);
        Photo photo = photoRepository.findById(request.getPhotoId())
            .orElseThrow(() -> new ResourceNotFoundException("Photo", request.getPhotoId()));
        if (!photo.getOrder().getId().equals(orderId)) {
            throw new BusinessException("Photo does not belong to this order");
        }
        photo.setClientComment(request.getComment());
        photoRepository.save(photo);
    }

    @Transactional(readOnly = true)
    public PhotoDto.GalleryStats getStats(Long orderId) {
        requireOrder(orderId);
        PhotoDto.GalleryStats stats = new PhotoDto.GalleryStats();
        stats.setRawCount(photoRepository.countByOrderIdAndPhotoType(orderId, Photo.PhotoType.RAW));
        stats.setPreviewCount(photoRepository.countByOrderIdAndPhotoType(orderId, Photo.PhotoType.PREVIEW));
        stats.setEditedCount(photoRepository.countByOrderIdAndPhotoType(orderId, Photo.PhotoType.EDITED));
        stats.setSelectedCount(photoRepository.countByOrderIdAndSelectedByClientTrue(orderId));
        stats.setAlbumCount(photoRepository.countByOrderIdAndPhotoType(orderId, Photo.PhotoType.ALBUM));
        stats.setSuggestedRemovalCount(photoRepository.countByOrderIdAndSuggestedRemovalTrue(orderId));
        return stats;
    }

    @Transactional(readOnly = true)
    public List<PhotoDto.Response> getSuggestedRemovals(Long orderId) {
        requireOrder(orderId);
        return photoRepository.findByOrderIdAndSuggestedRemovalTrue(orderId).stream()
            .map(this::toResponse).collect(Collectors.toList());
    }

    /** Re-runs AI analysis for photos in this order that don't have one yet (e.g. uploaded before this feature existed), then re-clusters duplicates. */
    public PhotoDto.GalleryStats reanalyze(Long orderId) {
        Order order = requireOrder(orderId);
        List<Photo> unanalyzed = photoRepository.findByOrderId(orderId).stream()
            .filter(p -> p.getPhash() == null)
            .collect(Collectors.toList());
        for (Photo p : unanalyzed) {
            String path = p.getPreviewPath() != null ? p.getPreviewPath() : p.getFilePath();
            analyzeIfDecodable(p, path);
        }
        photoRepository.saveAll(unanalyzed);
        photoAnalysisService.regroupDuplicates(order.getId());
        return getStats(orderId);
    }

    public void delete(Long photoId) {
        Photo photo = photoRepository.findById(photoId)
            .orElseThrow(() -> new ResourceNotFoundException("Photo", photoId));
        enforceOrderOwnership(photo.getOrder());
        deleteFiles(photo);
        photoRepository.delete(photo);
    }

    public PhotoDto.BulkDeleteResponse bulkDelete(List<Long> photoIds) {
        int deleted = 0;
        for (Long id : photoIds) {
            Optional<Photo> found = photoRepository.findById(id);
            if (found.isEmpty()) continue;
            Photo photo = found.get();
            enforceOrderOwnership(photo.getOrder());
            deleteFiles(photo);
            photoRepository.delete(photo);
            deleted++;
        }
        PhotoDto.BulkDeleteResponse res = new PhotoDto.BulkDeleteResponse();
        res.setDeleted(deleted);
        return res;
    }

    private void deleteFiles(Photo photo) {
        try {
            Files.deleteIfExists(Paths.get(basePath, photo.getFilePath()));
            if (photo.getPreviewPath() != null) {
                Files.deleteIfExists(Paths.get(basePath, photo.getPreviewPath()));
            }
        } catch (IOException e) {
            log.warn("Could not delete file: {}", e.getMessage());
        }
    }

    /** Fetches the order and enforces that it belongs to the current tenant. */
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

    /** Trims and caps a client-facing folder label; blank means "no folder". */
    static String normalizeFolder(String folder) {
        if (folder == null) return null;
        String f = folder.trim().replaceAll("\\s+", " ");
        if (f.isEmpty()) return null;
        return f.length() > 100 ? f.substring(0, 100) : f;
    }

    private String buildFolderPath(Order order, Photo.PhotoType type) {
        int year       = order.getEventDate().getYear();
        String clientEvent = order.getClient().getName().replaceAll("\\s+", "_")
            + "_" + order.getEventType().name();
        return year + "/" + clientEvent + "/" + type.name();
    }

    private PhotoDto.Response toResponse(Photo p) {
        PhotoDto.Response r = new PhotoDto.Response();
        r.setId(p.getId());
        r.setOrderId(p.getOrder().getId());
        r.setFileName(p.getFileName());
        r.setFolder(p.getFolder());
        r.setFilePath(p.getFilePath());
        String preview = p.getPreviewPath() != null ? p.getPreviewPath() : p.getFilePath();
        r.setPreviewUrl("/api/files/" + preview);
        r.setPhotoType(p.getPhotoType());
        r.setFileSize(p.getFileSize());
        r.setSelectedByClient(p.isSelectedByClient());
        r.setMarkedForAlbum(p.isMarkedForAlbum());
        r.setSelectionOrder(p.getSelectionOrder());
        r.setClientComment(p.getClientComment());
        r.setCreatedAt(p.getCreatedAt());
        r.setSharpnessScore(p.getSharpnessScore());
        r.setBlurry(p.isBlurry());
        r.setDuplicateGroupId(p.getDuplicateGroupId());
        r.setSuggestedRemoval(p.isSuggestedRemoval());
        return r;
    }
}
