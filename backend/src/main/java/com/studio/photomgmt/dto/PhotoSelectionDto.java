package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.PhotoSelectionSession;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class PhotoSelectionDto {

    // - Studio side -

    @Data
    public static class SettingsRequest {
        /** null or 0 = unlimited. */
        @Min(0)
        private Integer maxSelection;
        private Boolean active;
    }

    @Data
    public static class SessionResponse {
        private Long id;
        private Long orderId;
        private String orderNumber;
        private String clientName;
        private String clientMobile;
        private String accessKey;
        private String pin;
        private Integer maxSelection;
        private boolean active;
        private PhotoSelectionSession.Status status;
        private LocalDateTime submittedAt;
        private LocalDateTime createdAt;
        private long previewCount;
        private long selectedCount;
    }

    @Data
    public static class SelectedPhoto {
        private Long id;
        private String fileName;
        private String folder;
        private String previewUrl;
        private Integer selectionOrder;
        private String clientComment;
    }

    // - Client (public) side -

    @Data
    public static class PublicInfo {
        private String studioName;
        private String eventLabel;
        private boolean active;
    }

    @Data
    public static class VerifyRequest {
        @NotBlank
        @Size(min = 6, max = 6)
        private String pin;
    }

    @Data
    public static class VerifyResponse {
        private String token;
    }

    @Data
    public static class ClientPhoto {
        private Long id;
        private String fileName;
        private String folder;
        private String previewUrl;
        private boolean selected;
        private String comment;
    }

    @Data
    public static class Gallery {
        private String studioName;
        private String clientName;
        private String eventLabel;
        private Integer maxSelection;
        private PhotoSelectionSession.Status status;
        private LocalDateTime submittedAt;
        private long selectedCount;
        private List<String> folders;
        private List<ClientPhoto> photos;
    }

    @Data
    public static class ToggleRequest {
        private boolean selected;
    }

    @Data
    public static class CommentRequest {
        @Size(max = 1000)
        private String comment;
    }

    @Data
    public static class DownloadLink {
        private String url;
    }

    @Data
    public static class ToggleResponse {
        private Long photoId;
        private boolean selected;
        private long selectedCount;
    }
}
