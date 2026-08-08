package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Album;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AlbumRepository extends JpaRepository<Album, Long> {

    Optional<Album> findByOrderId(Long orderId);

    Page<Album> findByOrder_Studio_Id(Long studioId, Pageable pageable);

    Page<Album> findByOrder_Studio_IdAndStatus(Long studioId, Album.AlbumStatus status, Pageable pageable);

    Page<Album> findByStatus(Album.AlbumStatus status, Pageable pageable);

    long countByOrder_Studio_IdAndStatus(Long studioId, Album.AlbumStatus status);

    long countByStatus(Album.AlbumStatus status);
}
