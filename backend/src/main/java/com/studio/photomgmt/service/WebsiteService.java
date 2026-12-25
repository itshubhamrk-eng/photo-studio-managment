package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.WebsiteConfigDto;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.entity.WebsiteConfig;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.repository.WebsiteConfigRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class WebsiteService {

    private final WebsiteConfigRepository websiteConfigRepository;
    private final StudioRepository        studioRepository;
    private final TenantContext           tenant;

    /** Not read-only: the first visit saves the default website settings. */
    @Transactional
    public WebsiteConfigDto.Response getForCurrentStudio() {
        Long studioId = tenant.resolveStudio(null);
        WebsiteConfig cfg = websiteConfigRepository.findByStudioId(studioId)
            .orElseGet(() -> buildDefault(studioId));
        return toResponse(cfg);
    }

    /** Public endpoint - no auth required. */
    @Transactional(readOnly = true)
    public WebsiteConfigDto.PublicResponse getPublicBySlug(String slug) {
        WebsiteConfig cfg = websiteConfigRepository.findBySlug(slug)
            .filter(WebsiteConfig::isPublished)
            .orElseThrow(() -> new ResourceNotFoundException("Website", 0L));
        return toPublicResponse(cfg);
    }

    /** Returns the studio's website config (creates default if none exists). */
    @Transactional(readOnly = true)
    public WebsiteConfigDto.PublicResponse getPublicByStudioId(Long studioId) {
        studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));
        WebsiteConfig cfg = websiteConfigRepository.findByStudioId(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Website config for studio", studioId));
        return toPublicResponse(cfg);
    }

    @Transactional(readOnly = true)
    public Long resolveStudioIdBySlug(String slug) {
        return websiteConfigRepository.findBySlug(slug)
            .filter(WebsiteConfig::isPublished)
            .map(cfg -> cfg.getStudio().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Website", 0L));
    }

    public WebsiteConfigDto.Response save(WebsiteConfigDto.SaveRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        WebsiteConfig cfg = websiteConfigRepository.findByStudioId(studioId)
            .orElse(WebsiteConfig.builder().studio(studio).build());

        // Slug uniqueness check
        if (cfg.getId() == null) {
            if (websiteConfigRepository.existsBySlug(request.getSlug())) {
                throw new DuplicateResourceException("Slug '" + request.getSlug() + "' is already taken");
            }
        } else {
            if (websiteConfigRepository.existsBySlugAndIdNot(request.getSlug(), cfg.getId())) {
                throw new DuplicateResourceException("Slug '" + request.getSlug() + "' is already taken");
            }
        }

        cfg.setSlug(request.getSlug());
        cfg.setTagline(request.getTagline());
        cfg.setAboutText(request.getAboutText());
        cfg.setHeroImagePath(request.getHeroImagePath());
        cfg.setCity(request.getCity());
        cfg.setWhatsappNumber(request.getWhatsappNumber());
        cfg.setInstagramUrl(request.getInstagramUrl());
        cfg.setFacebookUrl(request.getFacebookUrl());
        cfg.setYoutubeUrl(request.getYoutubeUrl());
        cfg.setServicesText(request.getServicesText());
        cfg.setPublished(request.isPublished());

        return toResponse(websiteConfigRepository.save(cfg));
    }

    // - Helpers -

    private WebsiteConfig buildDefault(Long studioId) {
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));
        String slug = studio.getStudioName()
            .toLowerCase()
            .replaceAll("[^a-z0-9\\s-]", "")
            .replaceAll("\\s+", "-")
            .replaceAll("-+", "-");
        if (slug.length() > 80) slug = slug.substring(0, 80);
        // Ensure uniqueness
        String base = slug;
        int i = 1;
        while (websiteConfigRepository.existsBySlug(slug)) {
            slug = base + "-" + i++;
        }
        WebsiteConfig cfg = WebsiteConfig.builder()
            .studio(studio)
            .slug(slug)
            .tagline("Professional Photography Studio")
            .published(false)
            .build();
        return websiteConfigRepository.save(cfg);
    }

    private WebsiteConfigDto.Response toResponse(WebsiteConfig cfg) {
        WebsiteConfigDto.Response r = new WebsiteConfigDto.Response();
        r.setId(cfg.getId());
        r.setStudioId(cfg.getStudio().getId());
        r.setStudioName(cfg.getStudio().getStudioName());
        r.setSlug(cfg.getSlug());
        r.setTagline(cfg.getTagline());
        r.setAboutText(cfg.getAboutText());
        r.setHeroImagePath(cfg.getHeroImagePath());
        r.setCity(cfg.getCity());
        r.setWhatsappNumber(cfg.getWhatsappNumber());
        r.setInstagramUrl(cfg.getInstagramUrl());
        r.setFacebookUrl(cfg.getFacebookUrl());
        r.setYoutubeUrl(cfg.getYoutubeUrl());
        r.setServicesText(cfg.getServicesText());
        r.setPublished(cfg.isPublished());
        r.setWebsiteUrl("/studio/" + cfg.getSlug());
        r.setCreatedAt(cfg.getCreatedAt());
        r.setUpdatedAt(cfg.getUpdatedAt());
        return r;
    }

    private WebsiteConfigDto.PublicResponse toPublicResponse(WebsiteConfig cfg) {
        Studio s = cfg.getStudio();
        WebsiteConfigDto.PublicResponse r = new WebsiteConfigDto.PublicResponse();
        r.setStudioName(s.getStudioName());
        r.setOwnerName(s.getOwnerName());
        r.setLogoPath(s.getLogoPath());
        r.setSlug(cfg.getSlug());
        r.setTagline(cfg.getTagline());
        r.setAboutText(cfg.getAboutText());
        r.setHeroImagePath(cfg.getHeroImagePath());
        r.setCity(cfg.getCity());
        r.setWhatsappNumber(cfg.getWhatsappNumber());
        r.setInstagramUrl(cfg.getInstagramUrl());
        r.setFacebookUrl(cfg.getFacebookUrl());
        r.setYoutubeUrl(cfg.getYoutubeUrl());
        r.setServicesText(cfg.getServicesText());
        r.setEmail(s.getEmail());
        r.setMobile(s.getMobile());
        return r;
    }
}
