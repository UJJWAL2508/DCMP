package com.dcmp.controller;

import net.coobird.thumbnailator.Thumbnails;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private static final String UPLOAD_DIR = "uploads";
    private static final int MAX_DIMENSION = 1920;
    private static final double QUALITY = 0.80;

    @PostMapping
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("No file provided");
        }
        File dir = new File(UPLOAD_DIR);
        if (!dir.exists()) dir.mkdirs();

        long originalSize = file.getSize();
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "image";

        BufferedImage image = ImageIO.read(file.getInputStream());
        if (image == null) {
            throw new IllegalArgumentException("Unsupported or corrupt image file");
        }

        // Preserve transparency: PNG (lossless) for images with an alpha channel, JPEG otherwise.
        boolean hasAlpha = image.getColorModel().hasAlpha();
        String ext = hasAlpha ? "png" : "jpg";
        String filename = UUID.randomUUID() + "." + ext;
        Path outPath = Paths.get(UPLOAD_DIR, filename);

        Thumbnails.Builder<BufferedImage> builder = Thumbnails.of(image)
                .size(MAX_DIMENSION, MAX_DIMENSION)
                .keepAspectRatio(true)
                .outputFormat(ext);
        if (!hasAlpha) {
            builder.outputQuality(QUALITY); // quality applies to JPEG only
        }
        builder.toFile(outPath.toFile());

        long compressedSize = Files.size(outPath);

        return ResponseEntity.ok(Map.of(
                "url", "/uploads/" + filename,
                "filename", filename,
                "originalName", originalName,
                "originalSize", formatSize(originalSize),
                "compressedSize", formatSize(compressedSize)
        ));
    }

    private String formatSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.1f KB", bytes / 1024.0);
        return String.format("%.1f MB", bytes / (1024.0 * 1024));
    }
}
