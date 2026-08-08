package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.VideoClip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VideoClipRepository extends JpaRepository<VideoClip, Long> {

    List<VideoClip> findByOrderIdOrderByCreatedAtAsc(Long orderId);

    List<VideoClip> findByIdInOrderByCreatedAtAsc(List<Long> ids);

    long countByOrderId(Long orderId);
}
