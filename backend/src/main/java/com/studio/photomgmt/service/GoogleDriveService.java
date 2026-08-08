package com.studio.photomgmt.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.HttpTransport;
import com.google.api.client.http.InputStreamContent;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.drive.Drive;
import com.google.api.services.drive.model.File;
import com.google.api.services.drive.model.Permission;
import com.google.auth.http.HttpCredentialsAdapter;
import com.google.auth.oauth2.UserCredentials;
import com.studio.photomgmt.dto.DriveDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.StudioDriveConnection;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.repository.StudioDriveConnectionRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.TokenEncryptionUtil;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;

@Service
@Slf4j
public class GoogleDriveService {

    private static final String AUTH_URL  = "https://accounts.google.com/o/oauth2/v2/auth";
    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String REVOKE_URL = "https://oauth2.googleapis.com/revoke";
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final String APP_NAME = "PhotoStudio Management System";

    private final StudioDriveConnectionRepository connectionRepository;
    private final OrderRepository orderRepository;
    private final StudioRepository studioRepository;
    private final PhotoRepository photoRepository;
    private final TenantContext tenant;
    private final TokenEncryptionUtil tokenEncryption;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${google.drive.client-id}")
    private String clientId;

    @Value("${google.drive.client-secret}")
    private String clientSecret;

    @Value("${google.drive.redirect-uri}")
    private String redirectUri;

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    public GoogleDriveService(StudioDriveConnectionRepository connectionRepository,
                               OrderRepository orderRepository,
                               StudioRepository studioRepository,
                               PhotoRepository photoRepository,
                               TenantContext tenant,
                               TokenEncryptionUtil tokenEncryption) {
        this.connectionRepository = connectionRepository;
        this.orderRepository = orderRepository;
        this.studioRepository = studioRepository;
        this.photoRepository = photoRepository;
        this.tenant = tenant;
        this.tokenEncryption = tokenEncryption;
    }

    private SecretKey stateKey() {
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
    }

    // ---------- OAuth connect flow ----------

    public String buildConsentUrl() {
        Long studioId = tenant.studioId();
        if (studioId == null) {
            throw new BusinessException("Only studio accounts can connect Google Drive");
        }
        String state = Jwts.builder()
            .subject(String.valueOf(studioId))
            .claim("purpose", "drive-connect")
            .claim("username", tenant.currentUsername())
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + 10 * 60 * 1000))
            .signWith(stateKey())
            .compact();

        return UriComponentsBuilder.fromHttpUrl(AUTH_URL)
            .queryParam("client_id", clientId)
            .queryParam("redirect_uri", redirectUri)
            .queryParam("response_type", "code")
            .queryParam("scope", SCOPE)
            .queryParam("access_type", "offline")
            .queryParam("prompt", "consent")
            .queryParam("state", state)
            .build()
            .toUriString();
    }

    public String handleCallback(String code, String state) {
        Long studioId;
        String username;
        try {
            var claims = Jwts.parser().verifyWith(stateKey()).build().parseSignedClaims(state).getPayload();
            if (!"drive-connect".equals(claims.get("purpose"))) throw new IllegalArgumentException("bad purpose");
            studioId = Long.valueOf(claims.getSubject());
            username = claims.get("username", String.class);
        } catch (Exception e) {
            log.warn("Google Drive callback: invalid state: {}", e.getMessage());
            return frontendUrl + "/settings?driveError=1";
        }

        try {
            JsonNode tokenResponse = exchangeCodeForTokens(code);
            String refreshToken = tokenResponse.path("refresh_token").asText(null);
            String accessToken  = tokenResponse.path("access_token").asText(null);
            int expiresIn       = tokenResponse.path("expires_in").asInt(3600);

            if (refreshToken == null) {
                log.warn("Google Drive callback: no refresh_token returned (user may have already granted consent without prompt=consent)");
                return frontendUrl + "/settings?driveError=1";
            }

            Studio resolvedStudio = studioRepository.findById(studioId)
                .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

            UserCredentials credentials = UserCredentials.newBuilder()
                .setClientId(clientId)
                .setClientSecret(clientSecret)
                .setAccessToken(new com.google.auth.oauth2.AccessToken(accessToken, null))
                .setRefreshToken(refreshToken)
                .build();
            Drive drive = buildDriveClient(credentials);

            String email = drive.about().get().setFields("user").execute().getUser().getEmailAddress();

            File folderMetadata = new File()
                .setName("PhotoStudio - " + resolvedStudio.getStudioName())
                .setMimeType("application/vnd.google-apps.folder");
            File rootFolder = drive.files().create(folderMetadata).setFields("id").execute();

            StudioDriveConnection connection = connectionRepository.findByStudioId(studioId)
                .orElseGet(() -> StudioDriveConnection.builder().studio(resolvedStudio).build());
            connection.setStudio(resolvedStudio);
            connection.setStatus(StudioDriveConnection.ConnectionStatus.CONNECTED);
            connection.setConnectedEmail(email);
            connection.setEncryptedRefreshToken(tokenEncryption.encrypt(refreshToken));
            connection.setTokenExpiresAt(LocalDateTime.now().plusSeconds(expiresIn));
            connection.setDriveRootFolderId(rootFolder.getId());
            connection.setConnectedByUsername(username);
            connection.setConnectedAt(LocalDateTime.now());
            connectionRepository.save(connection);

            return frontendUrl + "/settings?driveConnected=1";
        } catch (Exception e) {
            log.error("Google Drive connect failed for studio {}: {}", studioId, e.getMessage(), e);
            return frontendUrl + "/settings?driveError=1";
        }
    }

    private JsonNode exchangeCodeForTokens(String code) throws IOException {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("code", code);
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("redirect_uri", redirectUri);
        form.add("grant_type", "authorization_code");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(form, headers);

        String body = restTemplate.postForObject(TOKEN_URL, request, String.class);
        return objectMapper.readTree(body);
    }

    // ---------- Status / disconnect ----------

    @Transactional(readOnly = true)
    public DriveDto.StatusResponse getStatus() {
        Long studioId = tenant.studioId();
        DriveDto.StatusResponse response = new DriveDto.StatusResponse();
        if (studioId == null) {
            response.setConnected(false);
            return response;
        }
        connectionRepository.findByStudioId(studioId).ifPresentOrElse(conn -> {
            response.setConnected(conn.getStatus() == StudioDriveConnection.ConnectionStatus.CONNECTED);
            response.setConnectedEmail(conn.getConnectedEmail());
            response.setConnectedAt(conn.getConnectedAt());
        }, () -> response.setConnected(false));
        return response;
    }

    public void disconnect() {
        Long studioId = tenant.studioId();
        if (studioId == null) return;
        connectionRepository.findByStudioId(studioId).ifPresent(conn -> {
            try {
                String refreshToken = tokenEncryption.decrypt(conn.getEncryptedRefreshToken());
                MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
                form.add("token", refreshToken);
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
                restTemplate.postForObject(REVOKE_URL, new HttpEntity<>(form, headers), String.class);
            } catch (Exception e) {
                log.warn("Failed to revoke Google Drive token for studio {}: {}", studioId, e.getMessage());
            }
            connectionRepository.delete(conn);
        });
    }

    // ---------- Push order photos ----------

    @Transactional
    public DriveDto.PushResponse pushOrderToDrive(Long orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        enforceOrderOwnership(order);

        StudioDriveConnection connection = connectionRepository.findByStudioId(order.getStudio().getId())
            .filter(c -> c.getStatus() == StudioDriveConnection.ConnectionStatus.CONNECTED)
            .orElseThrow(() -> new BusinessException("Google Drive is not connected for this studio. Connect it from Settings first."));

        UserCredentials credentials = UserCredentials.newBuilder()
            .setClientId(clientId)
            .setClientSecret(clientSecret)
            .setRefreshToken(tokenEncryption.decrypt(connection.getEncryptedRefreshToken()))
            .build();
        Drive drive = buildDriveClient(credentials);

        try {
            String folderId = order.getDriveFolderId();
            String folderLink;
            if (folderId == null || folderId.isBlank()) {
                File folderMetadata = new File()
                    .setName(order.getOrderNumber() + "_" + order.getClient().getName().replaceAll("\\s+", "_"))
                    .setMimeType("application/vnd.google-apps.folder")
                    .setParents(Collections.singletonList(connection.getDriveRootFolderId()));
                File folder = drive.files().create(folderMetadata).setFields("id, webViewLink").execute();
                folderId = folder.getId();

                Permission publicPermission = new Permission().setType("anyone").setRole("reader");
                drive.permissions().create(folderId, publicPermission).execute();

                folderLink = folder.getWebViewLink() != null
                    ? folder.getWebViewLink()
                    : "https://drive.google.com/drive/folders/" + folderId;
            } else {
                folderLink = order.getDriveFolderLink();
            }

            List<Photo> photos = photoRepository.findByOrderId(orderId);
            int uploaded = 0, failed = 0;
            List<String> errors = new ArrayList<>();

            for (Photo photo : photos) {
                try {
                    uploadPhoto(drive, folderId, photo);
                    uploaded++;
                } catch (Exception e) {
                    log.warn("Failed to push photo {} to Drive: {}", photo.getId(), e.getMessage());
                    errors.add(photo.getFileName() + ": " + e.getMessage());
                    failed++;
                }
            }

            order.setDriveFolderId(folderId);
            order.setDriveFolderLink(folderLink);
            order.setDrivePushedAt(LocalDateTime.now());
            orderRepository.save(order);

            DriveDto.PushResponse response = new DriveDto.PushResponse();
            response.setFolderId(folderId);
            response.setFolderLink(folderLink);
            response.setUploaded(uploaded);
            response.setFailed(failed);
            response.setErrors(errors);
            return response;
        } catch (IOException e) {
            throw new BusinessException("Failed to push order to Google Drive: " + e.getMessage());
        }
    }

    private void uploadPhoto(Drive drive, String folderId, Photo photo) throws IOException {
        Path source = Paths.get(basePath).resolve(photo.getFilePath()).normalize();
        if (!Files.exists(source)) {
            throw new IOException("File not found on disk: " + photo.getFilePath());
        }
        String driveName = photo.getPhotoType().name() + "_" + photo.getFileName();
        File fileMetadata = new File().setName(driveName).setParents(Collections.singletonList(folderId));
        String contentType = Files.probeContentType(source);
        if (contentType == null) contentType = "application/octet-stream";

        try (InputStream in = Files.newInputStream(source)) {
            InputStreamContent mediaContent = new InputStreamContent(contentType, in);
            drive.files().create(fileMetadata, mediaContent).setFields("id").execute();
        }
    }

    private void enforceOrderOwnership(Order order) {
        if (tenant.isSystemAdmin()) return;
        Long studioId = tenant.studioId();
        if (studioId != null && !studioId.equals(order.getStudio().getId())) {
            throw new SecurityException("Access denied to order from another studio");
        }
    }

    private Drive buildDriveClient(UserCredentials credentials) {
        try {
            HttpTransport transport = GoogleNetHttpTransport.newTrustedTransport();
            return new Drive.Builder(transport, GsonFactory.getDefaultInstance(), new HttpCredentialsAdapter(credentials))
                .setApplicationName(APP_NAME)
                .build();
        } catch (Exception e) {
            throw new BusinessException("Failed to initialize Google Drive client: " + e.getMessage());
        }
    }
}
