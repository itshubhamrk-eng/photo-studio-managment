package com.studio.photomgmt.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

/**
 * Render (and Heroku-style) managed Postgres only exposes a single
 * {@code postgres://user:pass@host:port/db} connection string via env var
 * injection — Spring's JDBC datasource needs {@code jdbc:postgresql://host:port/db}
 * with username/password split out. This rewrites DATABASE_URL into the three
 * properties Spring expects, at highest precedence, before context refresh.
 * No-op (and local MySQL config in application.yml is untouched) when
 * DATABASE_URL isn't set, e.g. local dev.
 */
public class RenderDatabaseUrlPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String databaseUrl = environment.getProperty("DATABASE_URL");
        if (databaseUrl == null || databaseUrl.isBlank()) return;

        URI uri = URI.create(databaseUrl);
        String[] userInfo = uri.getUserInfo().split(":", 2);
        int port = uri.getPort() == -1 ? 5432 : uri.getPort();

        Map<String, Object> props = new HashMap<>();
        props.put("spring.datasource.url",
            "jdbc:postgresql://" + uri.getHost() + ":" + port + uri.getPath());
        props.put("spring.datasource.username", userInfo[0]);
        props.put("spring.datasource.password", userInfo.length > 1 ? userInfo[1] : "");

        environment.getPropertySources().addFirst(new MapPropertySource("renderDatabaseUrl", props));
    }
}
