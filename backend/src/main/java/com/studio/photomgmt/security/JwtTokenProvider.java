package com.studio.photomgmt.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.stream.Collectors;

@Component
@Slf4j
public class JwtTokenProvider {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    @Value("${jwt.refresh-expiration}")
    private long refreshExpiration;

    private SecretKey key() {
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
    }

    /** Access token — embeds roles for quick permission checks without DB hit. */
    public String generateAccessToken(Authentication authentication) {
        UserDetails principal = (UserDetails) authentication.getPrincipal();
        String roles = authentication.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .collect(Collectors.joining(","));

        return Jwts.builder()
            .subject(principal.getUsername())
            .claim("roles", roles)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + jwtExpiration))
            .signWith(key())
            .compact();
    }

    /** Overload used after token refresh (no Authentication object available). */
    public String generateAccessToken(String username) {
        return buildToken(username, jwtExpiration);
    }

    public String generateRefreshToken(String username) {
        return buildToken(username, refreshExpiration);
    }

    private String buildToken(String subject, long expiration) {
        return Jwts.builder()
            .subject(subject)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + expiration))
            .signWith(key())
            .compact();
    }

    /**
     * Impersonation token — subject is the studio admin's username so the existing
     * filter loads UserDetails correctly. Extra claims carry the audit context.
     */
    public String generateImpersonationToken(String studioAdminUsername,
                                             Long originalAdminId,
                                             Long studioId,
                                             Long auditId) {
        return Jwts.builder()
            .subject(studioAdminUsername)
            .claim("impersonated",    true)
            .claim("originalAdminId", originalAdminId)
            .claim("studioId",        studioId)
            .claim("auditId",         auditId)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + jwtExpiration))
            .signWith(key())
            .compact();
    }

    public boolean isImpersonationToken(String token) {
        try {
            Object flag = parseClaims(token).get("impersonated");
            return Boolean.TRUE.equals(flag);
        } catch (Exception e) {
            return false;
        }
    }

    public Long getAuditIdFromToken(String token) {
        Object val = parseClaims(token).get("auditId");
        return val instanceof Number n ? n.longValue() : null;
    }

    // - Scoped (non-login) tokens -

    public static final String PURPOSE_CLAIM = "purpose";
    public static final String PHOTO_SELECTION_PURPOSE = "photo-selection";
    private static final long PHOTO_SELECTION_TTL_MS = 30L * 24 * 60 * 60 * 1000;

    /**
     * Token for a client in a photo-selection session (no user account). Carries a
     * {@code purpose} claim so {@link JwtAuthenticationFilter} never treats it as a login.
     */
    public String generatePhotoSelectionToken(Long sessionId, int tokenVersion) {
        return Jwts.builder()
            .subject("photo-selection:" + sessionId)
            .claim(PURPOSE_CLAIM, PHOTO_SELECTION_PURPOSE)
            .claim("sid", sessionId)
            .claim("ver", tokenVersion)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + PHOTO_SELECTION_TTL_MS))
            .signWith(key())
            .compact();
    }

    /** Returns {sessionId, tokenVersion} for a valid photo-selection token, or null. */
    public long[] parsePhotoSelectionToken(String token) {
        try {
            Claims c = parseClaims(token);
            if (!PHOTO_SELECTION_PURPOSE.equals(c.get(PURPOSE_CLAIM))) return null;
            Object sid = c.get("sid"), ver = c.get("ver");
            if (!(sid instanceof Number s) || !(ver instanceof Number v)) return null;
            return new long[] { s.longValue(), v.longValue() };
        } catch (Exception e) {
            return null;
        }
    }

    public static final String SELECTION_DOWNLOAD_PURPOSE = "selection-download";
    private static final long SELECTION_DOWNLOAD_TTL_MS = 5L * 60 * 1000;

    /**
     * Short-lived token embedded in a plain download URL, so the browser can stream a large
     * ZIP natively (no Authorization header possible on a navigation). Issued only after the
     * caller's tenant access to the order was checked.
     */
    public String generateSelectionDownloadToken(Long orderId) {
        return Jwts.builder()
            .subject("selection-download:" + orderId)
            .claim(PURPOSE_CLAIM, SELECTION_DOWNLOAD_PURPOSE)
            .claim("oid", orderId)
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + SELECTION_DOWNLOAD_TTL_MS))
            .signWith(key())
            .compact();
    }

    /** Order id for a valid selection-download token, or null. */
    public Long parseSelectionDownloadToken(String token) {
        try {
            Claims c = parseClaims(token);
            if (!SELECTION_DOWNLOAD_PURPOSE.equals(c.get(PURPOSE_CLAIM))) return null;
            return c.get("oid") instanceof Number n ? n.longValue() : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** True for single-purpose tokens (photo selection, Drive OAuth state) that must never authenticate a user. */
    public boolean isPurposeToken(String token) {
        try {
            return parseClaims(token).get(PURPOSE_CLAIM) != null;
        } catch (Exception e) {
            return false;
        }
    }

    public String getUsernameFromToken(String token) {
        return parseClaims(token).getSubject();
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser().verifyWith(key()).build().parseSignedClaims(token);
            return true;
        } catch (ExpiredJwtException e) {
            log.warn("JWT expired: {}", e.getMessage());
        } catch (UnsupportedJwtException e) {
            log.warn("JWT unsupported: {}", e.getMessage());
        } catch (MalformedJwtException e) {
            log.warn("JWT malformed: {}", e.getMessage());
        } catch (SecurityException e) {
            log.warn("JWT signature invalid: {}", e.getMessage());
        } catch (IllegalArgumentException e) {
            log.warn("JWT empty claims: {}", e.getMessage());
        }
        return false;
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
            .verifyWith(key()).build()
            .parseSignedClaims(token)
            .getPayload();
    }
}
