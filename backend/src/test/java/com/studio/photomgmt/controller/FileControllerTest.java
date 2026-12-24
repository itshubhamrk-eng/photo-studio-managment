package com.studio.photomgmt.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.util.UriUtils;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FileControllerTest {

    private static final byte[] PHOTO = {1, 2, 3};

    @TempDir
    Path tmp;

    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        FileController controller = new FileController();
        ReflectionTestUtils.setField(controller, "basePath", Files.createDirectory(tmp.resolve("uploads")).toString());
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    /** Photos are stored in a folder named after the client, and browsers percent-encode that name. */
    @Test
    void servesPhotosOfClientsWithHindiNames() throws Exception {
        assertServed("2026/प्रिया_WEDDING/PREVIEW/a.jpg");
    }

    @Test
    void servesNamesWithSymbols() throws Exception {
        assertServed("2026/Priya_&_Rohan_WEDDING/PREVIEW/a.jpg");
        assertServed("2026/A+B_WEDDING/PREVIEW/a.jpg");
    }

    @Test
    void missingFileIsNotFound() throws Exception {
        mvc.perform(get(URI.create("/api/files/2026/none.jpg")).contextPath("/api")).andExpect(status().isNotFound());
    }

    @Test
    void neverServesFilesOutsideTheUploadFolder() throws Exception {
        Files.write(tmp.resolve("secret.txt"), PHOTO);
        Files.createDirectory(tmp.resolve("uploads-old"));
        Files.write(tmp.resolve("uploads-old/secret.txt"), PHOTO);
        for (String path : new String[]{"%2e%2e/secret.txt", "..%2Fsecret.txt", "../uploads-old/secret.txt",
                UriUtils.encode(tmp.resolve("secret.txt").toString(), StandardCharsets.UTF_8)}) {
            mvc.perform(get(URI.create("/api/files/" + path)).contextPath("/api")).andExpect(status().isNotFound());
        }
    }

    private void assertServed(String path) throws Exception {
        Path file = tmp.resolve("uploads").resolve(path);
        Files.createDirectories(file.getParent());
        Files.write(file, PHOTO);
        mvc.perform(get(URI.create("/api/files/" + UriUtils.encodePath(path, StandardCharsets.UTF_8))).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(content().bytes(PHOTO));
    }
}
