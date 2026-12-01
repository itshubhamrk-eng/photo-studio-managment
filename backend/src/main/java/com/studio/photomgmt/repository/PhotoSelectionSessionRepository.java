package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.PhotoSelectionSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PhotoSelectionSessionRepository extends JpaRepository<PhotoSelectionSession, Long> {

    Optional<PhotoSelectionSession> findByOrderId(Long orderId);

    Optional<PhotoSelectionSession> findByAccessKey(String accessKey);
}
