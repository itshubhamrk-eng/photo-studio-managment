package com.studio.photomgmt.dto;

import com.studio.photomgmt.entity.HighlightReel;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class HighlightReelDto {

    @Data
    public static class GenerateRequest {
        @NotNull
        @Min(10)
        private Integer targetDurationSeconds;

        /** Null = keep each segment's original synced audio (with a fade-out). */
        private Long musicTrackId;

        /** Null/empty = use every video clip currently uploaded for the order. */
        private List<Long> videoClipIds;
    }

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private HighlightReel.ReelStatus status;
        private Integer targetDurationSeconds;
        private Long musicTrackId;
        private String musicTrackName;
        private String outputUrl;
        private Double actualDurationSeconds;
        private String errorMessage;
        private LocalDateTime createdAt;
        private LocalDateTime completedAt;
    }
}
