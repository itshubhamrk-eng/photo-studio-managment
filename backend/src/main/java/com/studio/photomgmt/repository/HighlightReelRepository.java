package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.HighlightReel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HighlightReelRepository extends JpaRepository<HighlightReel, Long> {

    List<HighlightReel> findByOrderIdOrderByCreatedAtDesc(Long orderId);
}
