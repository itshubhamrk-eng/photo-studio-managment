package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.PhotoSelectionDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.NotificationRepository;
import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.repository.PhotoSelectionSessionRepository;
import com.studio.photomgmt.repository.UserRepository;
import com.studio.photomgmt.security.JwtTokenProvider;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Client photo selection: the studio opens a session for an order and shares a link + PIN;
 * the client (no account) picks favourites from the order's PREVIEW photos and submits.
 *
 * Studio-side methods are tenant-checked via {@link TenantContext}. Client-side methods
 * ({@code client*}) authenticate with a scoped photo-selection token instead — never a
 * user login — and only ever touch the one order bound to that token's session.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PhotoSelectionService {

    static final int MAX_FAILED_PIN_ATTEMPTS = 5;
    static final int PIN_LOCK_MINUTES = 15;
    private static final DateTimeFormatter EVENT_DATE = DateTimeFormatter.ofPattern("d MMM yyyy");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final PhotoSelectionSessionRepository sessionRepository;
    private final PhotoRepository photoRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final TenantContext tenant;
    private final JwtTokenProvider jwtTokenProvider;
    private final WorkflowService workflowService;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    // ───────────────────────── Studio side ─────────────────────────

    /** Status check: returns null (not 404) when the order has no session yet. */
    @Transactional(readOnly = true)
    public PhotoSelectionDto.SessionResponse getForOrder(Long orderId) {
        requireOrder(orderId);
        return sessionRepository.findByOrderId(orderId).map(this::toSessionResponse).orElse(null);
    }

    /** Idempotent: returns the existing session if the order already has one. */
    public PhotoSelectionDto.SessionResponse create(Long orderId, PhotoSelectionDto.SettingsRequest req) {
        Order order = requireOrder(orderId);
        Optional<PhotoSelectionSession> existing = sessionRepository.findByOrderId(orderId);
        if (existing.isPresent()) return toSessionResponse(existing.get());

        PhotoSelectionSession session = PhotoSelectionSession.builder()
            .order(order)
            .accessKey(newAccessKey())
            .pin(newPin())
            .maxSelection(req != null ? normalizeLimit(req.getMaxSelection()) : null)
            .createdBy(tenant.currentUsername())
            .build();
        session = sessionRepository.save(session);
        if (photoRepository.countByOrderIdAndPhotoType(orderId, Photo.PhotoType.PREVIEW) > 0) {
            workflowService.onSelectionLinkCreated(orderId);
        }
        return toSessionResponse(session);
    }

    public PhotoSelectionDto.SessionResponse updateSettings(Long orderId, PhotoSelectionDto.SettingsRequest req) {
        PhotoSelectionSession session = requireSession(orderId);
        session.setMaxSelection(normalizeLimit(req.getMaxSelection()));
        if (req.getActive() != null) session.setActive(req.getActive());
        return toSessionResponse(session);
    }

    /** New PIN; every client token issued for the old PIN stops working. */
    public PhotoSelectionDto.SessionResponse regeneratePin(Long orderId) {
        PhotoSelectionSession session = requireSession(orderId);
        session.setPin(newPin());
        session.setTokenVersion(session.getTokenVersion() + 1);
        session.setFailedAttempts(0);
        session.setLockedUntil(null);
        return toSessionResponse(session);
    }

    /** Re-opens a submitted selection so the client can change it. */
    public PhotoSelectionDto.SessionResponse unlock(Long orderId) {
        PhotoSelectionSession session = requireSession(orderId);
        session.setStatus(PhotoSelectionSession.Status.OPEN);
        session.setSubmittedAt(null);
        workflowService.onSelectionReopened(orderId);
        return toSessionResponse(session);
    }

    @Transactional(readOnly = true)
    public List<PhotoSelectionDto.SelectedPhoto> getSelected(Long orderId) {
        requireOrder(orderId);
        return photoRepository
            .findByOrderIdAndPhotoTypeAndSelectedByClientTrueOrderBySelectionOrderAsc(orderId, Photo.PhotoType.PREVIEW)
            .stream().map(p -> {
                PhotoSelectionDto.SelectedPhoto s = new PhotoSelectionDto.SelectedPhoto();
                s.setId(p.getId());
                s.setFileName(p.getFileName());
                s.setFolder(p.getFolder());
                s.setPreviewUrl(previewUrl(p));
                s.setSelectionOrder(p.getSelectionOrder());
                s.setClientComment(p.getClientComment());
                return s;
            }).collect(Collectors.toList());
    }

    public PhotoSelectionDto.DownloadLink createDownloadLink(Long orderId) {
        requireOrder(orderId);
        if (photoRepository.countByOrderIdAndPhotoTypeAndSelectedByClientTrue(orderId, Photo.PhotoType.PREVIEW) == 0) {
            throw new BusinessException("The client hasn't selected any photos yet");
        }
        PhotoSelectionDto.DownloadLink link = new PhotoSelectionDto.DownloadLink();
        link.setUrl("/api/public/selection/download/" + jwtTokenProvider.generateSelectionDownloadToken(orderId));
        return link;
    }

    /** A file to put in the selection ZIP. */
    public record ZipItem(String entryName, Path path) {}

    public record ZipPlan(String zipFileName, List<ZipItem> items) {}

    /**
     * Resolves a download token into the list of files to stream. Runs inside a transaction
     * so streaming the (possibly huge) ZIP afterwards needs no DB access.
     */
    @Transactional(readOnly = true)
    public ZipPlan planDownload(String token) {
        Long orderId = jwtTokenProvider.parseSelectionDownloadToken(token);
        if (orderId == null) throw new SecurityException("Download link is invalid or has expired");
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        Set<String> used = new HashSet<>();
        List<ZipItem> items = new ArrayList<>();
        for (Photo p : photoRepository.findByOrderIdAndPhotoTypeAndSelectedByClientTrueOrderBySelectionOrderAsc(
                orderId, Photo.PhotoType.PREVIEW)) {
            String dir = p.getFolder() != null ? safeName(p.getFolder()) + "/" : "";
            items.add(new ZipItem(uniqueEntry(used, dir, safeName(p.getFileName())),
                Paths.get(basePath, p.getFilePath())));
        }
        return new ZipPlan(safeName(order.getOrderNumber()) + "-client-selection.zip", items);
    }

    // ───────────────────────── Client side (public) ─────────────────────────

    @Transactional(readOnly = true)
    public PhotoSelectionDto.PublicInfo clientInfo(String accessKey) {
        PhotoSelectionSession session = requireByKey(accessKey);
        PhotoSelectionDto.PublicInfo info = new PhotoSelectionDto.PublicInfo();
        info.setStudioName(session.getOrder().getStudio().getStudioName());
        info.setEventLabel(eventLabel(session.getOrder()));
        info.setActive(session.isActive());
        return info;
    }

    /** Wrong-PIN errors must still commit the failed-attempt counter, hence noRollbackFor. */
    @Transactional(noRollbackFor = BusinessException.class)
    public PhotoSelectionDto.VerifyResponse clientVerify(String accessKey, String pin) {
        PhotoSelectionSession session = requireByKey(accessKey);
        if (!session.isActive()) throw new BusinessException("Photo selection is currently closed by the studio");

        LocalDateTime now = LocalDateTime.now();
        if (session.getLockedUntil() != null && session.getLockedUntil().isAfter(now)) {
            throw new BusinessException("Too many wrong attempts. Please try again in a few minutes.");
        }
        if (!constantTimeEquals(session.getPin(), pin == null ? "" : pin.trim())) {
            int failed = session.getFailedAttempts() + 1;
            if (failed >= MAX_FAILED_PIN_ATTEMPTS) {
                session.setLockedUntil(now.plusMinutes(PIN_LOCK_MINUTES));
                failed = 0;
            }
            session.setFailedAttempts(failed);
            throw new BusinessException("Incorrect access code");
        }
        session.setFailedAttempts(0);
        session.setLockedUntil(null);

        PhotoSelectionDto.VerifyResponse res = new PhotoSelectionDto.VerifyResponse();
        res.setToken(jwtTokenProvider.generatePhotoSelectionToken(session.getId(), session.getTokenVersion()));
        return res;
    }

    @Transactional(readOnly = true)
    public PhotoSelectionDto.Gallery clientGallery(String accessKey, String token) {
        PhotoSelectionSession session = requireClientSession(accessKey, token);
        Order order = session.getOrder();
        List<Photo> photos = sortedPreviews(order.getId());

        PhotoSelectionDto.Gallery g = new PhotoSelectionDto.Gallery();
        g.setStudioName(order.getStudio().getStudioName());
        g.setClientName(order.getClient().getName());
        g.setEventLabel(eventLabel(order));
        g.setMaxSelection(session.getMaxSelection());
        g.setStatus(session.getStatus());
        g.setSubmittedAt(session.getSubmittedAt());
        g.setSelectedCount(photos.stream().filter(Photo::isSelectedByClient).count());
        g.setFolders(photos.stream().map(Photo::getFolder).filter(Objects::nonNull).distinct().toList());
        g.setPhotos(photos.stream().map(p -> {
            PhotoSelectionDto.ClientPhoto c = new PhotoSelectionDto.ClientPhoto();
            c.setId(p.getId());
            c.setFileName(p.getFileName());
            c.setFolder(p.getFolder());
            c.setPreviewUrl(previewUrl(p));
            c.setSelected(p.isSelectedByClient());
            c.setComment(p.getClientComment());
            return c;
        }).toList());
        return g;
    }

    public PhotoSelectionDto.ToggleResponse clientToggle(String accessKey, String token, Long photoId, boolean selected) {
        PhotoSelectionSession session = requireEditableSession(accessKey, token);
        Long orderId = session.getOrder().getId();
        Photo photo = requireClientPhoto(orderId, photoId);

        if (selected != photo.isSelectedByClient()) {
            if (selected) {
                long count = photoRepository.countByOrderIdAndPhotoTypeAndSelectedByClientTrue(orderId, Photo.PhotoType.PREVIEW);
                if (session.getMaxSelection() != null && count >= session.getMaxSelection()) {
                    throw new BusinessException("You can select up to " + session.getMaxSelection()
                        + " photos. Unselect one to choose another.");
                }
                photo.setSelectionOrder(photoRepository.maxSelectionOrder(orderId) + 1);
            } else {
                photo.setSelectionOrder(null);
            }
            photo.setSelectedByClient(selected);
            photoRepository.saveAndFlush(photo);
        }

        PhotoSelectionDto.ToggleResponse res = new PhotoSelectionDto.ToggleResponse();
        res.setPhotoId(photoId);
        res.setSelected(photo.isSelectedByClient());
        res.setSelectedCount(photoRepository.countByOrderIdAndPhotoTypeAndSelectedByClientTrue(orderId, Photo.PhotoType.PREVIEW));
        return res;
    }

    public void clientComment(String accessKey, String token, Long photoId, String comment) {
        PhotoSelectionSession session = requireEditableSession(accessKey, token);
        Photo photo = requireClientPhoto(session.getOrder().getId(), photoId);
        String c = comment == null ? null : comment.trim();
        photo.setClientComment(c == null || c.isEmpty() ? null : c);
    }

    public PhotoSelectionDto.Gallery clientSubmit(String accessKey, String token) {
        PhotoSelectionSession session = requireEditableSession(accessKey, token);
        Order order = session.getOrder();
        long count = photoRepository.countByOrderIdAndPhotoTypeAndSelectedByClientTrue(order.getId(), Photo.PhotoType.PREVIEW);
        if (count == 0) throw new BusinessException("Select at least one photo before submitting");

        session.setStatus(PhotoSelectionSession.Status.SUBMITTED);
        session.setSubmittedAt(LocalDateTime.now());
        workflowService.onSelectionSubmitted(order.getId(), count);
        notifyStudio(order, count);
        return clientGallery(accessKey, token);
    }

    // ───────────────────────── Helpers ─────────────────────────

    private void notifyStudio(Order order, long count) {
        try {
            for (User admin : new LinkedHashSet<>(userRepository.findStudioAdminUsers(order.getStudio().getId()))) {
                notificationRepository.save(Notification.builder()
                    .user(admin)
                    .title("Client photo selection submitted")
                    .message(order.getClient().getName() + " selected " + count + " photo(s) for order "
                        + order.getOrderNumber() + ".")
                    .type(Notification.NotificationType.SELECTION_PENDING)
                    .referenceId(order.getId())
                    .referenceType("ORDER")
                    .build());
            }
        } catch (Exception e) {
            // A notification failure must never block the client's submit.
            log.warn("Could not notify studio about selection for order {}: {}", order.getId(), e.getMessage());
        }
    }

    private PhotoSelectionSession requireClientSession(String accessKey, String token) {
        return checkClientAccess(requireByKey(accessKey), token);
    }

    private PhotoSelectionSession checkClientAccess(PhotoSelectionSession session, String token) {
        long[] parsed = token == null ? null : jwtTokenProvider.parsePhotoSelectionToken(token);
        if (parsed == null || parsed[0] != session.getId() || parsed[1] != session.getTokenVersion()) {
            throw new SecurityException("Please enter your access code again");
        }
        if (!session.isActive()) throw new BusinessException("Photo selection is currently closed by the studio");
        return session;
    }

    /** Locks the session row: without it, simultaneous taps all pass the limit check before any is saved. */
    private PhotoSelectionSession requireEditableSession(String accessKey, String token) {
        PhotoSelectionSession session = checkClientAccess(
            sessionRepository.findByAccessKeyForUpdate(accessKey == null ? "" : accessKey)
                .orElseThrow(() -> new ResourceNotFoundException("This selection link is not valid")), token);
        if (session.getStatus() == PhotoSelectionSession.Status.SUBMITTED) {
            throw new BusinessException("Your selection has been submitted. Contact the studio to make changes.");
        }
        return session;
    }

    private Photo requireClientPhoto(Long orderId, Long photoId) {
        Photo photo = photoRepository.findById(photoId)
            .orElseThrow(() -> new ResourceNotFoundException("Photo", photoId));
        if (!photo.getOrder().getId().equals(orderId) || photo.getPhotoType() != Photo.PhotoType.PREVIEW) {
            throw new ResourceNotFoundException("Photo", photoId);
        }
        return photo;
    }

    private PhotoSelectionSession requireByKey(String accessKey) {
        return sessionRepository.findByAccessKey(accessKey == null ? "" : accessKey)
            .orElseThrow(() -> new ResourceNotFoundException("This selection link is not valid"));
    }

    private PhotoSelectionSession requireSession(Long orderId) {
        requireOrder(orderId);
        return sessionRepository.findByOrderId(orderId)
            .orElseThrow(() -> new BusinessException("Client selection hasn't been set up for this order yet"));
    }

    private Order requireOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId == null || !studioId.equals(order.getStudio().getId())) {
                throw new SecurityException("Access denied to order from another studio");
            }
        }
        return order;
    }

    /** Folders in upload order (first photo uploaded into each), then file name; unfoldered last. */
    private List<Photo> sortedPreviews(Long orderId) {
        List<Photo> photos = new ArrayList<>(photoRepository.findByOrderIdAndPhotoType(orderId, Photo.PhotoType.PREVIEW));
        Map<String, Long> folderRank = new HashMap<>();
        for (Photo p : photos) {
            if (p.getFolder() != null) folderRank.merge(p.getFolder(), p.getId(), Math::min);
        }
        photos.sort(Comparator
            .comparing((Photo p) -> p.getFolder() == null ? Long.MAX_VALUE : folderRank.get(p.getFolder()))
            .thenComparing(Photo::getFileName, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(Photo::getId));
        return photos;
    }

    private PhotoSelectionDto.SessionResponse toSessionResponse(PhotoSelectionSession s) {
        Order o = s.getOrder();
        PhotoSelectionDto.SessionResponse r = new PhotoSelectionDto.SessionResponse();
        r.setId(s.getId());
        r.setOrderId(o.getId());
        r.setOrderNumber(o.getOrderNumber());
        r.setClientName(o.getClient().getName());
        r.setClientMobile(o.getClient().getMobile());
        r.setAccessKey(s.getAccessKey());
        r.setPin(s.getPin());
        r.setMaxSelection(s.getMaxSelection());
        r.setActive(s.isActive());
        r.setStatus(s.getStatus());
        r.setSubmittedAt(s.getSubmittedAt());
        r.setCreatedAt(s.getCreatedAt());
        r.setPreviewCount(photoRepository.countByOrderIdAndPhotoType(o.getId(), Photo.PhotoType.PREVIEW));
        r.setSelectedCount(photoRepository.countByOrderIdAndPhotoTypeAndSelectedByClientTrue(o.getId(), Photo.PhotoType.PREVIEW));
        return r;
    }

    private static String previewUrl(Photo p) {
        return "/api/files/" + (p.getPreviewPath() != null ? p.getPreviewPath() : p.getFilePath());
    }

    private static String eventLabel(Order o) {
        String type = o.getEventType().name().replace('_', ' ').toLowerCase(Locale.ROOT);
        type = Character.toUpperCase(type.charAt(0)) + type.substring(1);
        return o.getEventDate() != null ? type + " · " + o.getEventDate().format(EVENT_DATE) : type;
    }

    private static Integer normalizeLimit(Integer limit) {
        return limit == null || limit <= 0 ? null : limit;
    }

    private static String newPin() {
        return String.format("%06d", RANDOM.nextInt(1_000_000));
    }

    private static String newAccessKey() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static boolean constantTimeEquals(String a, String b) {
        return java.security.MessageDigest.isEqual(a.getBytes(), b.getBytes());
    }

    /** Strips path separators and traversal so a ZIP entry can't escape its folder when extracted. */
    static String safeName(String name) {
        String s = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        s = s.replaceAll("^\\.+", "");
        return s.isEmpty() ? "photo" : s;
    }

    private static String uniqueEntry(Set<String> used, String dir, String file) {
        String candidate = dir + file;
        int dot = file.lastIndexOf('.');
        String base = dot > 0 ? file.substring(0, dot) : file;
        String ext = dot > 0 ? file.substring(dot) : "";
        for (int n = 2; !used.add(candidate.toLowerCase(Locale.ROOT)); n++) {
            candidate = dir + base + " (" + n + ")" + ext;
        }
        return candidate;
    }
}
