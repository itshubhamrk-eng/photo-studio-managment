package com.studio.photomgmt.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

public class DriveDto {

    @Data
    public static class ConnectResponse {
        private String url;
    }

    @Data
    public static class StatusResponse {
        private boolean connected;
        private String connectedEmail;
        private LocalDateTime connectedAt;
    }

    @Data
    public static class PushResponse {
        private String folderId;
        private String folderLink;
        private int uploaded;
        private int failed;
        private List<String> errors;
    }
}
