package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.MusicTrackDto;
import com.studio.photomgmt.entity.MusicTrack;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.MusicTrackRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.FfmpegUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class MusicTrackService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".mp3", ".wav", ".m4a");

    private final MusicTrackRepository musicTrackRepository;
    private final StudioRepository studioRepository;
    private final TenantContext tenant;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    @Transactional(readOnly = true)
    public List<MusicTrackDto.Response> getAll() {
        Long studioId = tenant.resolveStudio(null);
        return musicTrackRepository.findByStudioIdOrderBySortOrderAscTrackNameAsc(studioId).stream()
            .map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MusicTrackDto.Response> getActive() {
        Long studioId = tenant.resolveStudio(null);
        return musicTrackRepository.findByStudioIdAndActiveTrueOrderBySortOrderAscTrackNameAsc(studioId).stream()
            .map(this::toResponse).collect(Collectors.toList());
    }

    public MusicTrackDto.Response upload(String trackName, MultipartFile file) throws IOException {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        String originalName = StringUtils.cleanPath(
            Objects.requireNonNull(file.getOriginalFilename()));
        String ext = originalName.substring(originalName.lastIndexOf('.')).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BusinessException("Unsupported audio format: " + ext);
        }
        String uniqueName = UUID.randomUUID() + ext;

        String folderPath = "music-library/" + studioId;
        Path targetDir = Paths.get(basePath, folderPath);
        Files.createDirectories(targetDir);

        Path targetPath = targetDir.resolve(uniqueName);
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        String storedFilePath = folderPath + "/" + uniqueName;

        MusicTrack track = MusicTrack.builder()
            .studio(studio)
            .trackName(trackName)
            .filePath(storedFilePath)
            .durationSeconds(FfmpegUtil.probeDurationSeconds(targetPath))
            .createdBy(tenant.currentUsername())
            .build();

        return toResponse(musicTrackRepository.save(track));
    }

    public MusicTrackDto.Response update(Long id, MusicTrackDto.UpdateRequest request) {
        MusicTrack track = findById(id);
        if (request.getTrackName() != null) track.setTrackName(request.getTrackName());
        if (request.getActive() != null) track.setActive(request.getActive());
        if (request.getSortOrder() != null) track.setSortOrder(request.getSortOrder());
        return toResponse(musicTrackRepository.save(track));
    }

    public void delete(Long id) {
        MusicTrack track = findById(id);
        try {
            Files.deleteIfExists(Paths.get(basePath, track.getFilePath()));
        } catch (IOException e) {
            log.warn("Could not delete music file: {}", e.getMessage());
        }
        musicTrackRepository.delete(track);
    }

    private MusicTrack findById(Long id) {
        MusicTrack track = musicTrackRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Music track", id));
        enforceStudio(track.getStudio().getId());
        return track;
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to resource from another studio");
            }
        }
    }

    private MusicTrackDto.Response toResponse(MusicTrack t) {
        MusicTrackDto.Response r = new MusicTrackDto.Response();
        r.setId(t.getId());
        r.setTrackName(t.getTrackName());
        r.setFileUrl("/api/files/" + t.getFilePath());
        r.setDurationSeconds(t.getDurationSeconds());
        r.setActive(t.getActive());
        r.setSortOrder(t.getSortOrder());
        r.setCreatedAt(t.getCreatedAt());
        return r;
    }
}
