package com.studio.photomgmt.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class VideoClipDto {

    @Data
    public static class Response {
        private Long id;
        private Long orderId;
        private String fileName;
        private String fileUrl;
        private Double durationSeconds;
        private Long fileSize;
        private LocalDateTime createdAt;
    }

    @Data
    public static class UploadResponse {
        private int uploaded;
        private int failed;
        private List<Response> clips;
        private List<String> errors;
    }
}
