package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.Photo;
import com.studio.photomgmt.repository.PhotoRepository;
import com.studio.photomgmt.util.MediaScoreUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.awt.image.BufferedImage;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Local, classical computer-vision photo review: perceptual-hash near-duplicate
 * (burst shot) clustering + Laplacian-variance blur detection. No external
 * API/model — everything runs in-process on the already-decoded preview image.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PhotoAnalysisService {

    private final PhotoRepository photoRepository;

    @Value("${photo.analysis.enabled:true}")
    private boolean enabled;

    @Value("${photo.analysis.blur-threshold:45.0}")
    private double blurThreshold;

    @Value("${photo.analysis.duplicate-hamming-threshold:8}")
    private int duplicateHammingThreshold;

    /** Computes phash + sharpness for a single photo from its already-decoded image. Mutates the entity, does not save. */
    public void analyze(Photo photo, BufferedImage image) {
        if (!enabled || image == null) return;
        try {
            photo.setPhash(MediaScoreUtil.averageHash(image));
            double sharpness = MediaScoreUtil.laplacianVariance(
                MediaScoreUtil.toGrayscale(MediaScoreUtil.resize(image, 256)));
            photo.setSharpnessScore(sharpness);
            photo.setBlurry(sharpness < blurThreshold);
        } catch (Exception e) {
            log.warn("Photo analysis failed for {}: {}", photo.getFileName(), e.getMessage());
        }
    }

    /** Re-clusters near-duplicates and refreshes suggestedRemoval flags for every analyzed photo in the order. */
    @org.springframework.transaction.annotation.Transactional
    public void regroupDuplicates(Long orderId) {
        if (!enabled) return;
        List<Photo> analyzed = photoRepository.findByOrderId(orderId).stream()
            .filter(p -> p.getPhash() != null)
            .collect(Collectors.toList());
        if (analyzed.isEmpty()) return;

        Map<Long, Long> parent = new HashMap<>();
        for (Photo p : analyzed) parent.put(p.getId(), p.getId());

        for (int i = 0; i < analyzed.size(); i++) {
            for (int j = i + 1; j < analyzed.size(); j++) {
                Photo a = analyzed.get(i), b = analyzed.get(j);
                if (MediaScoreUtil.hamming(a.getPhash(), b.getPhash()) <= duplicateHammingThreshold) {
                    MediaScoreUtil.union(parent, a.getId(), b.getId());
                }
            }
        }

        Map<Long, List<Photo>> groups = analyzed.stream()
            .collect(Collectors.groupingBy(p -> MediaScoreUtil.find(parent, p.getId())));

        for (List<Photo> group : groups.values()) {
            if (group.size() < 2) {
                Photo p = group.get(0);
                p.setDuplicateGroupId(null);
                p.setSuggestedRemoval(p.isBlurry());
                continue;
            }
            long groupId = group.stream().mapToLong(Photo::getId).min().orElseThrow();
            Photo best = group.stream()
                .max(java.util.Comparator
                    .comparing((Photo p) -> p.getSharpnessScore() == null ? Double.NEGATIVE_INFINITY : p.getSharpnessScore())
                    .thenComparing(p -> p.getFileSize() == null ? 0L : p.getFileSize()))
                .orElseThrow();
            for (Photo p : group) {
                p.setDuplicateGroupId(groupId);
                p.setSuggestedRemoval(p != best || p.isBlurry());
            }
        }
        photoRepository.saveAll(analyzed);
    }
}
