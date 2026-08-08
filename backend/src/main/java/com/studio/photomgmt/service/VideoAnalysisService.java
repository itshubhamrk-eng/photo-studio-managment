package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.VideoClip;
import com.studio.photomgmt.util.FfmpegUtil;
import com.studio.photomgmt.util.MediaScoreUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Scene/highlight selection for raw video clips — extends the same local, classical
 * CV approach as {@code PhotoAnalysisService} (Laplacian sharpness + perceptual-hash
 * dedupe, via the shared {@link MediaScoreUtil}) to a per-second frame sampling of
 * each clip. No external API/model.
 *
 * Per {@code windowSeconds}-long sliding window: scores sharpness (avg Laplacian
 * variance) and "motion quality" (moderate frame-to-frame change is favored over
 * static or extreme/shaky segments), dedupes near-identical windows (repeated takes)
 * via the same union-find clustering used for photo burst detection, then greedily
 * selects the highest-scoring windows — capped per source clip for variety and spaced
 * to avoid overlap — until the target reel duration is met.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class VideoAnalysisService {

    private static final int WINDOW_SECONDS = 4;
    private static final int STEP_SECONDS = 2;
    private static final int DEDUPE_HAMMING_THRESHOLD = 6;
    /** Target frame-to-frame hamming distance (out of 64 bits) representing "pleasant" motion. */
    private static final double TARGET_MOTION = 8.0;
    private static final double MOTION_BAND = 10.0;

    @Value("${storage.local.base-path:./uploads}")
    private String basePath;

    public static class Segment {
        public final VideoClip clip;
        public final double startSeconds;
        public final double lengthSeconds;
        public final double score;

        public Segment(VideoClip clip, double startSeconds, double lengthSeconds, double score) {
            this.clip = clip;
            this.startSeconds = startSeconds;
            this.lengthSeconds = lengthSeconds;
            this.score = score;
        }
    }

    private static class Window {
        VideoClip clip;
        double startSeconds;
        double sharpness;
        double motionQuality;
        long phash;
        double combinedScore;
    }

    /** Analyzes every clip and returns the chosen highlight segments, ordered chronologically for narrative flow. */
    public List<Segment> selectHighlights(List<VideoClip> clips, int targetDurationSeconds) {
        List<Window> candidates = new ArrayList<>();
        for (VideoClip clip : clips) {
            try {
                candidates.addAll(scoreClip(clip));
            } catch (Exception e) {
                log.warn("Skipping clip {} in highlight analysis: {}", clip.getFileName(), e.getMessage());
            }
        }
        if (candidates.isEmpty()) return List.of();

        double maxSharpness = candidates.stream().mapToDouble(w -> w.sharpness).max().orElse(1);
        if (maxSharpness <= 0) maxSharpness = 1;
        for (Window w : candidates) {
            double normSharpness = Math.min(1.0, w.sharpness / maxSharpness);
            w.combinedScore = 0.6 * normSharpness + 0.4 * w.motionQuality;
        }

        List<Window> deduped = dedupeByPerceptualHash(candidates);
        deduped.sort((a, b) -> Double.compare(b.combinedScore, a.combinedScore));

        int windowCount = Math.max(1, (int) Math.ceil(targetDurationSeconds / (double) WINDOW_SECONDS));
        int capPerClip = Math.max(2, (windowCount * 2) / Math.max(1, clips.size()));

        Map<Long, Integer> pickedPerClip = new HashMap<>();
        Map<Long, List<Double>> pickedStartsPerClip = new HashMap<>();
        List<Window> selected = new ArrayList<>();
        double totalDuration = 0;

        for (Window w : deduped) {
            if (totalDuration >= targetDurationSeconds) break;
            int already = pickedPerClip.getOrDefault(w.clip.getId(), 0);
            if (already >= capPerClip) continue;

            List<Double> starts = pickedStartsPerClip.computeIfAbsent(w.clip.getId(), k -> new ArrayList<>());
            boolean overlaps = starts.stream().anyMatch(s -> Math.abs(s - w.startSeconds) < WINDOW_SECONDS);
            if (overlaps) continue;

            selected.add(w);
            starts.add(w.startSeconds);
            pickedPerClip.put(w.clip.getId(), already + 1);
            totalDuration += WINDOW_SECONDS;
        }

        selected.sort(Comparator
            .comparing((Window w) -> w.clip.getCreatedAt())
            .thenComparingDouble(w -> w.startSeconds));

        return selected.stream()
            .map(w -> new Segment(w.clip, w.startSeconds, WINDOW_SECONDS, w.combinedScore))
            .collect(Collectors.toList());
    }

    private List<Window> scoreClip(VideoClip clip) throws IOException, InterruptedException {
        Path clipPath = Paths.get(basePath, clip.getFilePath());
        Path frameDir = Files.createTempDirectory("reel-frames-");
        try {
            FfmpegUtil.run(List.of(
                "ffmpeg", "-y", "-i", clipPath.toString(),
                "-vf", "fps=1", "-q:v", "4",
                frameDir.resolve("f_%05d.jpg").toString()
            ), Duration.ofMinutes(5));

            List<Path> frames;
            try (var stream = Files.list(frameDir)) {
                frames = stream.sorted().collect(Collectors.toList());
            }
            if (frames.size() < WINDOW_SECONDS) return List.of();

            double[] sharpness = new double[frames.size()];
            long[] phash = new long[frames.size()];
            for (int i = 0; i < frames.size(); i++) {
                BufferedImage img = ImageIO.read(frames.get(i).toFile());
                if (img == null) continue;
                BufferedImage small = MediaScoreUtil.resize(img, 256);
                sharpness[i] = MediaScoreUtil.laplacianVariance(MediaScoreUtil.toGrayscale(small));
                phash[i] = MediaScoreUtil.averageHash(img);
            }

            List<Window> windows = new ArrayList<>();
            for (int start = 0; start + WINDOW_SECONDS <= frames.size(); start += STEP_SECONDS) {
                double sumSharp = 0;
                int motionSamples = 0;
                double sumMotion = 0;
                for (int i = start; i < start + WINDOW_SECONDS; i++) {
                    sumSharp += sharpness[i];
                    if (i > start) {
                        sumMotion += MediaScoreUtil.hamming(phash[i - 1], phash[i]);
                        motionSamples++;
                    }
                }
                Window w = new Window();
                w.clip = clip;
                w.startSeconds = start;
                w.sharpness = sumSharp / WINDOW_SECONDS;
                double avgMotion = motionSamples > 0 ? sumMotion / motionSamples : 0;
                w.motionQuality = Math.max(0, 1 - Math.abs(avgMotion - TARGET_MOTION) / MOTION_BAND);
                w.phash = phash[start + WINDOW_SECONDS / 2];
                windows.add(w);
            }
            return windows;
        } finally {
            FfmpegUtil.deleteRecursive(frameDir);
        }
    }

    /** Clusters near-identical windows (repeated takes / static shots) across all clips, keeping the best-scoring one per cluster. */
    private List<Window> dedupeByPerceptualHash(List<Window> windows) {
        Map<Integer, Integer> parent = new HashMap<>();
        for (int i = 0; i < windows.size(); i++) parent.put(i, i);

        for (int i = 0; i < windows.size(); i++) {
            for (int j = i + 1; j < windows.size(); j++) {
                if (MediaScoreUtil.hamming(windows.get(i).phash, windows.get(j).phash) <= DEDUPE_HAMMING_THRESHOLD) {
                    union(parent, i, j);
                }
            }
        }

        Map<Integer, List<Integer>> groups = new HashMap<>();
        for (int i = 0; i < windows.size(); i++) {
            groups.computeIfAbsent(find(parent, i), k -> new ArrayList<>()).add(i);
        }

        List<Window> best = new ArrayList<>();
        for (List<Integer> group : groups.values()) {
            group.stream()
                .map(windows::get)
                .max(Comparator.comparingDouble(w -> w.combinedScore))
                .ifPresent(best::add);
        }
        return best;
    }

    private int find(Map<Integer, Integer> parent, int x) {
        while (parent.get(x) != x) x = parent.get(x);
        return x;
    }

    private void union(Map<Integer, Integer> parent, int a, int b) {
        int ra = find(parent, a), rb = find(parent, b);
        if (ra != rb) parent.put(ra, rb);
    }
}
