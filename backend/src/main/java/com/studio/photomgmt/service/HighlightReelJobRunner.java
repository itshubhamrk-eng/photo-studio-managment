package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.HighlightReel;
import com.studio.photomgmt.entity.MusicTrack;
import com.studio.photomgmt.entity.Notification;
import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.entity.User;
import com.studio.photomgmt.entity.VideoClip;
import com.studio.photomgmt.repository.HighlightReelRepository;
import com.studio.photomgmt.repository.MusicTrackRepository;
import com.studio.photomgmt.repository.NotificationRepository;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.repository.UserRepository;
import com.studio.photomgmt.repository.VideoClipRepository;
import com.studio.photomgmt.util.FfmpegUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Runs the actual ffmpeg pipeline for a queued {@link HighlightReel} on a dedicated,
 * bounded executor ({@code videoProcessingExecutor}). Deliberately NOT wrapped in a
 * single DB transaction — the job takes minutes and must not hold a connection that
 * whole time. Each status update is its own short repository call instead.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class HighlightReelJobRunner {

    private static final double PHOTO_SEGMENT_SECONDS = 3.0;
    /** Cap how much of the reel selected photos can occupy so raw footage still gets a fair share when both are present. */
    private static final double MAX_PHOTO_SHARE = 0.4;

    private final HighlightReelRepository highlightReelRepository;
    private final VideoClipRepository videoClipRepository;
    private final MusicTrackRepository musicTrackRepository;
    private final PhotoRepository photoRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final VideoAnalysisService videoAnalysisService;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    @Async("videoProcessingExecutor")
    public void processReel(Long reelId, Long orderId, List<Long> clipIds, List<Long> photoIds,
                             Long musicTrackId, Long requestedByUserId) {
        HighlightReel reel = highlightReelRepository.findById(reelId).orElse(null);
        if (reel == null) {
            log.warn("Highlight reel {} disappeared before processing started", reelId);
            return;
        }

        reel.setStatus(HighlightReel.ReelStatus.PROCESSING);
        highlightReelRepository.save(reel);

        Path tempDir = null;
        try {
            List<VideoClip> clips = clipIds.isEmpty()
                ? List.of() : videoClipRepository.findByIdInOrderByCreatedAtAsc(clipIds);
            // Photos are capped to a share of the reel only when there's video footage to fill the rest;
            // with no clips uploaded, selected photos alone may fill the entire target duration.
            double photoShare = clips.isEmpty() ? 1.0 : MAX_PHOTO_SHARE;
            List<Photo> photos = photoIds.isEmpty()
                ? List.of() : selectPhotoSubset(photoRepository.findByIdInOrderByCreatedAtAsc(photoIds), reel.getTargetDurationSeconds(), photoShare);

            double photoSeconds = photos.size() * PHOTO_SEGMENT_SECONDS;
            double videoTargetSeconds = Math.max(0, reel.getTargetDurationSeconds() - photoSeconds);

            List<VideoAnalysisService.Segment> videoSegments = (clips.isEmpty() || videoTargetSeconds <= 0)
                ? List.of() : videoAnalysisService.selectHighlights(clips, (int) Math.round(videoTargetSeconds));

            if (videoSegments.isEmpty() && photos.isEmpty()) {
                throw new IllegalStateException(
                    "Could not extract usable highlight segments (check ffmpeg installation and clip/photo quality)");
            }

            List<AssemblyItem> items = new ArrayList<>();
            for (VideoAnalysisService.Segment seg : videoSegments) {
                items.add(new AssemblyItem(seg, null, seg.clip.getCreatedAt()));
            }
            for (Photo photo : photos) {
                items.add(new AssemblyItem(null, photo, photo.getCreatedAt()));
            }
            items.sort(Comparator.comparing(i -> i.timestamp));

            tempDir = Files.createTempDirectory("reel-assemble-");
            Path assembled = assembleSegments(tempDir, items);
            Double assembledDuration = FfmpegUtil.probeDurationSeconds(assembled);
            double duration = assembledDuration != null ? assembledDuration
                : videoSegments.stream().mapToDouble(s -> s.lengthSeconds).sum() + photoSeconds;

            Path finalOut = tempDir.resolve("final.mp4");
            applyAudio(assembled, finalOut, duration, musicTrackId);

            String outputFolder = "highlight-reels/" + orderId;
            Path outputDir = Paths.get(basePath, outputFolder);
            Files.createDirectories(outputDir);
            String outputFileName = reelId + ".mp4";
            Path outputPath = outputDir.resolve(outputFileName);
            Files.copy(finalOut, outputPath, StandardCopyOption.REPLACE_EXISTING);

            Double actualDuration = FfmpegUtil.probeDurationSeconds(outputPath);

            reel.setStatus(HighlightReel.ReelStatus.COMPLETED);
            reel.setOutputFilePath(outputFolder + "/" + outputFileName);
            reel.setActualDurationSeconds(actualDuration != null ? actualDuration : duration);
            reel.setCompletedAt(LocalDateTime.now());
            highlightReelRepository.save(reel);

            notify(requestedByUserId, "Highlight reel ready",
                "Your AI highlight reel is ready to view and download.", reelId);

        } catch (Exception e) {
            log.error("Highlight reel {} failed: {}", reelId, e.getMessage(), e);
            reel.setStatus(HighlightReel.ReelStatus.FAILED);
            reel.setErrorMessage(truncate(e.getMessage()));
            reel.setCompletedAt(LocalDateTime.now());
            highlightReelRepository.save(reel);
            notify(requestedByUserId, "Highlight reel failed",
                "Highlight reel generation failed: " + truncate(e.getMessage()), reelId);
        } finally {
            if (tempDir != null) FfmpegUtil.deleteRecursive(tempDir);
        }
    }

    /** If there are more selected photos than the reel budget allows, sample evenly across the whole selection rather than just the first N. */
    private List<Photo> selectPhotoSubset(List<Photo> photos, int targetDurationSeconds, double photoShare) {
        int maxCount = (int) Math.floor((targetDurationSeconds * photoShare) / PHOTO_SEGMENT_SECONDS);
        if (maxCount <= 0 || photos.isEmpty()) return List.of();
        if (photos.size() <= maxCount) return photos;
        List<Photo> sampled = new ArrayList<>(maxCount);
        for (int i = 0; i < maxCount; i++) {
            sampled.add(photos.get((int) Math.floor(i * (photos.size() / (double) maxCount))));
        }
        return sampled;
    }

    private Path assembleSegments(Path tempDir, List<AssemblyItem> items) throws Exception {
        List<Path> segmentFiles = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            AssemblyItem item = items.get(i);
            Path segOut = tempDir.resolve(String.format("seg_%03d.mp4", i));
            if (item.segment != null) {
                extractVideoSegment(item.segment, segOut);
            } else {
                renderPhotoSegment(item.photo, segOut);
            }
            segmentFiles.add(segOut);
        }

        Path listFile = tempDir.resolve("list.txt");
        StringBuilder listContent = new StringBuilder();
        for (Path segFile : segmentFiles) {
            listContent.append("file '").append(segFile.toAbsolutePath()).append("'\n");
        }
        Files.writeString(listFile, listContent.toString());

        Path assembled = tempDir.resolve("assembled.mp4");
        FfmpegUtil.run(List.of(
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", listFile.toString(),
            "-c", "copy", assembled.toString()
        ), Duration.ofMinutes(3));
        return assembled;
    }

    private void extractVideoSegment(VideoAnalysisService.Segment seg, Path segOut) throws Exception {
        Path clipPath = Paths.get(basePath, seg.clip.getFilePath());
        FfmpegUtil.run(List.of(
            "ffmpeg", "-y",
            "-ss", String.valueOf(seg.startSeconds),
            "-i", clipPath.toString(),
            "-t", String.valueOf(seg.lengthSeconds),
            "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30",
            "-c:v", "libx264", "-crf", "23", "-preset", "veryfast",
            "-c:a", "aac", "-ar", "44100",
            segOut.toString()
        ), Duration.ofMinutes(3));
    }

    /** Slow zoom-in (Ken Burns) still-image segment with a silent audio track, matching video segments' format for concat. */
    private void renderPhotoSegment(Photo photo, Path segOut) throws Exception {
        Path photoPath = Paths.get(basePath, photo.getFilePath());
        FfmpegUtil.run(List.of(
            "ffmpeg", "-y",
            "-loop", "1", "-i", photoPath.toString(),
            "-f", "lavfi", "-i", "anullsrc=channel_layout=mono:sample_rate=44100",
            "-t", String.valueOf(PHOTO_SEGMENT_SECONDS),
            "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,"
                + "zoompan=z='min(zoom+0.0015,1.2)':d=1:s=1920x1080:fps=30",
            "-c:v", "libx264", "-crf", "23", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-ar", "44100", "-shortest",
            segOut.toString()
        ), Duration.ofMinutes(2));
    }

    /** One assembly slot: either a scored video window or a selected still photo, ordered chronologically by whichever timestamp applies. */
    private static class AssemblyItem {
        final VideoAnalysisService.Segment segment;
        final Photo photo;
        final LocalDateTime timestamp;

        AssemblyItem(VideoAnalysisService.Segment segment, Photo photo, LocalDateTime timestamp) {
            this.segment = segment;
            this.photo = photo;
            this.timestamp = timestamp;
        }
    }

    private void applyAudio(Path assembled, Path finalOut, double duration, Long musicTrackId) throws Exception {
        double fadeStart = Math.max(0, duration - 2);
        if (musicTrackId != null) {
            MusicTrack track = musicTrackRepository.findById(musicTrackId).orElse(null);
            if (track == null) {
                throw new IllegalStateException("Selected music track no longer exists");
            }
            Path musicPath = Paths.get(basePath, track.getFilePath());
            FfmpegUtil.run(List.of(
                "ffmpeg", "-y", "-i", assembled.toString(), "-i", musicPath.toString(),
                "-filter_complex", "[1:a]atrim=0:" + duration + ",afade=t=out:st=" + fadeStart + ":d=2[aout]",
                "-map", "0:v", "-map", "[aout]",
                "-c:v", "copy", "-c:a", "aac", "-shortest",
                finalOut.toString()
            ), Duration.ofMinutes(2));
        } else {
            FfmpegUtil.run(List.of(
                "ffmpeg", "-y", "-i", assembled.toString(),
                "-af", "afade=t=out:st=" + fadeStart + ":d=2",
                "-c:v", "copy", "-c:a", "aac",
                finalOut.toString()
            ), Duration.ofMinutes(2));
        }
    }

    private void notify(Long userId, String title, String message, Long reelId) {
        try {
            User userRef = userRepository.getReferenceById(userId);
            notificationRepository.save(Notification.builder()
                .user(userRef)
                .title(title)
                .message(message)
                .type(Notification.NotificationType.HIGHLIGHT_REEL_READY)
                .referenceId(reelId)
                .referenceType("HIGHLIGHT_REEL")
                .build());
        } catch (Exception ignored) {}
    }

    private String truncate(String s) {
        if (s == null) return "Unknown error";
        return s.length() <= 500 ? s : s.substring(0, 500);
    }
}
