package com.studio.photomgmt.util;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.awt.image.Raster;
import java.util.Map;

/**
 * Local, classical computer-vision scoring math shared by photo review
 * ({@code PhotoAnalysisService}) and video highlight-reel scene selection
 * ({@code VideoAnalysisService}). No external API/model — pure in-process math.
 */
public final class MediaScoreUtil {

    private MediaScoreUtil() {}

    /** 8x8 grayscale average hash — 64-bit fingerprint tolerant of resize/JPEG re-compression. */
    public static long averageHash(BufferedImage image) {
        BufferedImage small = toGrayscale(resize(image, 8, 8));
        Raster raster = small.getRaster();
        int[] samples = new int[64];
        long sum = 0;
        int idx = 0;
        for (int y = 0; y < 8; y++) {
            for (int x = 0; x < 8; x++) {
                int v = raster.getSample(x, y, 0);
                samples[idx++] = v;
                sum += v;
            }
        }
        double avg = sum / 64.0;
        long hash = 0;
        for (int i = 0; i < 64; i++) {
            if (samples[i] > avg) hash |= (1L << i);
        }
        return hash;
    }

    /** Variance of the Laplacian — standard, cheap sharpness/blur metric. Lower variance = flatter edges = blurrier. */
    public static double laplacianVariance(BufferedImage gray) {
        int w = gray.getWidth(), h = gray.getHeight();
        if (w < 3 || h < 3) return 0;
        Raster raster = gray.getRaster();
        double sum = 0, sumSq = 0;
        long count = 0;
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int lap = -4 * raster.getSample(x, y, 0)
                    + raster.getSample(x - 1, y, 0)
                    + raster.getSample(x + 1, y, 0)
                    + raster.getSample(x, y - 1, 0)
                    + raster.getSample(x, y + 1, 0);
                sum += lap;
                sumSq += (double) lap * lap;
                count++;
            }
        }
        double mean = sum / count;
        return (sumSq / count) - (mean * mean);
    }

    public static BufferedImage resize(BufferedImage src, int maxWidth) {
        int w = src.getWidth(), h = src.getHeight();
        if (w <= maxWidth) return src;
        int targetH = (int) Math.round(h * (maxWidth / (double) w));
        return resize(src, maxWidth, Math.max(1, targetH));
    }

    public static BufferedImage resize(BufferedImage src, int width, int height) {
        BufferedImage out = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, width, height, null);
        g.dispose();
        return out;
    }

    public static BufferedImage toGrayscale(BufferedImage src) {
        BufferedImage gray = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g = gray.createGraphics();
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return gray;
    }

    public static int hamming(long a, long b) { return Long.bitCount(a ^ b); }

    /** Union-find root lookup, keyed by an entity's own id (parent map seeded so parent.get(id) == id). */
    public static long find(Map<Long, Long> parent, long x) {
        while (parent.get(x) != x) { x = parent.get(x); }
        return x;
    }

    public static void union(Map<Long, Long> parent, long a, long b) {
        long ra = find(parent, a), rb = find(parent, b);
        if (ra != rb) parent.put(ra, rb);
    }
}
