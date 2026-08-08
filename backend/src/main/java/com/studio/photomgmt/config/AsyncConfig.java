package com.studio.photomgmt.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * Dedicated, bounded executor for ffmpeg highlight-reel jobs (CPU-heavy, multi-minute),
 * kept separate from Spring's default unbounded {@code @Async} executor used elsewhere
 * for lightweight fire-and-forget email sends.
 */
@Configuration
public class AsyncConfig {

    @Bean(name = "videoProcessingExecutor")
    public Executor videoProcessingExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(10);
        executor.setThreadNamePrefix("video-reel-");
        executor.initialize();
        return executor;
    }
}
