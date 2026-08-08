package com.studio.photomgmt.dto;

import lombok.Data;

import java.time.LocalDateTime;

public class MusicTrackDto {

    @Data
    public static class UpdateRequest {
        private String trackName;
        private Boolean active;
        private Integer sortOrder;
    }

    @Data
    public static class Response {
        private Long id;
        private String trackName;
        private String fileUrl;
        private Double durationSeconds;
        private Boolean active;
        private Integer sortOrder;
        private LocalDateTime createdAt;
    }
}
