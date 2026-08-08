package com.studio.photomgmt.util;

import lombok.extern.slf4j.Slf4j;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Thin wrapper around the system {@code ffmpeg}/{@code ffprobe} binaries, invoked via
 * {@link ProcessBuilder} argument arrays only — never a shell string — so there is no
 * command-injection surface even though clip/track file paths originate from user uploads.
 */
@Slf4j
public final class FfmpegUtil {

    private FfmpegUtil() {}

    /** Runs a command, waits for completion, and throws with the captured stderr tail on non-zero exit. */
    public static void run(List<String> command, Duration timeout) throws IOException, InterruptedException {
        log.debug("Running: {}", String.join(" ", command));
        ProcessBuilder pb = new ProcessBuilder(command).redirectErrorStream(true);
        Process process = pb.start();

        StringBuilder output = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append('\n');
                if (output.length() > 8000) output.delete(0, output.length() - 8000);
            }
        }

        boolean finished = process.waitFor(timeout.toSeconds(), java.util.concurrent.TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            throw new IOException("ffmpeg/ffprobe timed out after " + timeout.toSeconds() + "s");
        }
        if (process.exitValue() != 0) {
            throw new IOException("ffmpeg/ffprobe failed (exit " + process.exitValue() + "): "
                + tail(output.toString(), 1000));
        }
    }

    /** Probes a media file's duration in seconds via ffprobe. Returns null if the probe fails (e.g. ffmpeg not installed). */
    public static Double probeDurationSeconds(Path file) {
        try {
            List<String> command = new ArrayList<>(List.of(
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", file.toString()));
            ProcessBuilder pb = new ProcessBuilder(command);
            Process process = pb.start();
            String out;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                out = reader.readLine();
            }
            boolean finished = process.waitFor(30, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) { process.destroyForcibly(); return null; }
            if (process.exitValue() != 0 || out == null) return null;
            return Double.parseDouble(out.trim());
        } catch (Exception e) {
            log.debug("ffprobe duration probe failed for {}: {}", file, e.getMessage());
            return null;
        }
    }

    private static String tail(String s, int maxLen) {
        return s.length() <= maxLen ? s : s.substring(s.length() - maxLen);
    }

    /** Best-effort recursive delete of a temp working directory (frame extraction / segment assembly). */
    public static void deleteRecursive(Path dir) {
        try (var stream = Files.walk(dir)) {
            stream.sorted(Comparator.reverseOrder()).forEach(p -> {
                try { Files.deleteIfExists(p); } catch (IOException ignored) {}
            });
        } catch (IOException ignored) {
        } catch (UncheckedIOException ignored) {}
    }
}
