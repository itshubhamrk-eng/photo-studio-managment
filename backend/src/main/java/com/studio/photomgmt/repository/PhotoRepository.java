package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.Photo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PhotoRepository extends JpaRepository<Photo, Long> {

    List<Photo> findByOrderId(Long orderId);

    Page<Photo> findByOrderIdAndPhotoType(Long orderId, Photo.PhotoType photoType, Pageable pageable);

    List<Photo> findByOrderIdAndPhotoType(Long orderId, Photo.PhotoType photoType);

    List<Photo> findByOrderIdAndSelectedByClientTrue(Long orderId);

    List<Photo> findByIdInOrderByCreatedAtAsc(List<Long> ids);

    List<Photo> findByOrderIdAndMarkedForAlbumTrue(Long orderId);

    long countByOrderIdAndPhotoType(Long orderId, Photo.PhotoType photoType);

    long countByOrderIdAndSelectedByClientTrue(Long orderId);

    List<Photo> findByOrderIdAndSuggestedRemovalTrue(Long orderId);

    long countByOrderIdAndSuggestedRemovalTrue(Long orderId);

    @Query("SELECT COUNT(p) FROM Photo p WHERE p.order.id = :orderId AND p.photoType = 'PREVIEW'")
    long countPreviewPhotos(Long orderId);

    long countByOrderIdAndPhotoTypeAndSelectedByClientTrue(Long orderId, Photo.PhotoType photoType);

    List<Photo> findByOrderIdAndPhotoTypeAndSelectedByClientTrueOrderBySelectionOrderAsc(Long orderId, Photo.PhotoType photoType);

    @Query("SELECT COALESCE(MAX(p.selectionOrder), 0) FROM Photo p WHERE p.order.id = :orderId AND p.selectedByClient = true")
    int maxSelectionOrder(@Param("orderId") Long orderId);
}
