package com.studio.photomgmt.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.nio.file.Paths;

@RestController
@RequestMapping("/files")
@Slf4j
public class FileController {

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    @GetMapping("/**")
    public ResponseEntity<Resource> serveFile(
            @RequestParam(required = false) String inline,
            jakarta.servlet.http.HttpServletRequest request) {

        String requestUri = request.getRequestURI();
        // Strip /api/files/ prefix
        String filePath = requestUri.replaceFirst("^.*/api/files/", "");

        try {
            Path file = Paths.get(basePath).resolve(filePath).normalize();
            Resource resource = new UrlResource(file.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            String contentType = detectContentType(filePath);
            String disposition = inline != null ? "inline" : "attachment; filename=\"" + file.getFileName() + "\"";

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                    .body(resource);

        } catch (MalformedURLException e) {
            log.warn("Invalid file path: {}", filePath);
            return ResponseEntity.badRequest().build();
        }
    }

    private String detectContentType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png"))  return "image/png";
        if (lower.endsWith(".gif"))  return "image/gif";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".pdf"))  return "application/pdf";
        if (lower.endsWith(".zip"))  return "application/zip";
        if (lower.endsWith(".mp4"))  return "video/mp4";
        if (lower.endsWith(".mov"))  return "video/quicktime";
        if (lower.endsWith(".avi"))  return "video/x-msvideo";
        if (lower.endsWith(".mkv"))  return "video/x-matroska";
        if (lower.endsWith(".webm")) return "video/webm";
        if (lower.endsWith(".3gp"))  return "video/3gpp";
        return "application/octet-stream";
    }
}
