package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.Photo;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class PhotoDto {

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String fileName;
        private String folder;
        private String filePath;
        private String previewUrl;
        private String watermarkedUrl;
        private Photo.PhotoType photoType;
        private Long fileSize;
        private Integer width;
        private Integer height;
        private boolean selectedByClient;
        private boolean markedForAlbum;
        private Integer selectionOrder;
        private String clientComment;
        private LocalDateTime createdAt;
        private Double sharpnessScore;
        private boolean blurry;
        private Long duplicateGroupId;
        private boolean suggestedRemoval;
    }

    @Data
    public static class SelectionRequest {
        private List<Long> selectedPhotoIds;
        private List<Long> albumPhotoIds;
    }

    @Data
    public static class CommentRequest {
        private Long photoId;
        private String comment;
    }

    @Data
    public static class UploadResponse {
        private int uploaded;
        private int failed;
        private List<Response> photos;
        private List<String> errors;
    }

    @Data
    public static class GalleryStats {
        private long rawCount;
        private long previewCount;
        private long editedCount;
        private long selectedCount;
        private long albumCount;
        private long suggestedRemovalCount;
    }

    @Data
    public static class BulkDeleteRequest {
        private List<Long> photoIds;
    }

    @Data
    public static class BulkDeleteResponse {
        private int deleted;
    }
}
