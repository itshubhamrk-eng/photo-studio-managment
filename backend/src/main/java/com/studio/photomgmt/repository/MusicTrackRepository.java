package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.MusicTrack;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MusicTrackRepository extends JpaRepository<MusicTrack, Long> {

    List<MusicTrack> findByStudioIdOrderBySortOrderAscTrackNameAsc(Long studioId);

    List<MusicTrack> findByStudioIdAndActiveTrueOrderBySortOrderAscTrackNameAsc(Long studioId);
}
