package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.StudioDriveConnection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudioDriveConnectionRepository extends JpaRepository<StudioDriveConnection, Long> {

    Optional<StudioDriveConnection> findByStudioId(Long studioId);
}
