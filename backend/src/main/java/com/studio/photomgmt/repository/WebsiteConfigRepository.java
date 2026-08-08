package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.WebsiteConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WebsiteConfigRepository extends JpaRepository<WebsiteConfig, Long> {
    Optional<WebsiteConfig> findByStudioId(Long studioId);
    Optional<WebsiteConfig> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
}
