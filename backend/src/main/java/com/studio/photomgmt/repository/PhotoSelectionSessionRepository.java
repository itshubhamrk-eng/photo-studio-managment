package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.PhotoSelectionSession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PhotoSelectionSessionRepository extends JpaRepository<PhotoSelectionSession, Long> {

    Optional<PhotoSelectionSession> findByOrderId(Long orderId);

    Optional<PhotoSelectionSession> findByAccessKey(String accessKey);

    /**
     * Row-locks the session until the transaction ends, so client changes to one gallery run one at a time.
     * Must be the transaction's first query: on MySQL an earlier read would fix a stale snapshot.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM PhotoSelectionSession s WHERE s.accessKey = :accessKey")
    Optional<PhotoSelectionSession> findByAccessKeyForUpdate(String accessKey);
}
