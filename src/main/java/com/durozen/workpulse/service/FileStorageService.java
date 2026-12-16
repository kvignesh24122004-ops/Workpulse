package com.durozen.workpulse.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024; // 10 MB
    private static final List<String> ALLOWED_EXTENSIONS = List.of(
            "pdf", "doc", "docx", "xls", "xlsx", "csv",
            "png", "jpg", "jpeg", "gif", "txt", "zip"
    );

    private final Path rootLocation;

    public FileStorageService(
            @Value("${workpulse.storage.upload-dir:uploads}") String uploadDir) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize file storage directory", ex);
        }
    }

    public StoredFileInfo storeTaskFile(Long companyId, Long taskId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Uploaded file cannot be empty");
        }

        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "File size exceeds maximum limit of 10MB");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        String cleanFilename = StringUtils.cleanPath(Paths.get(rawName).getFileName().toString());

        if (cleanFilename.contains("..")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid file path sequence in filename");
        }

        String extension = extractExtension(cleanFilename);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported file type. Allowed: " + String.join(", ", ALLOWED_EXTENSIONS)
            );
        }

        String storageKey = "company-" + companyId + "/tasks/task-" + taskId + "/"
                + UUID.randomUUID() + "." + extension;

        Path destinationFile = this.rootLocation.resolve(storageKey).normalize();
        if (!destinationFile.startsWith(this.rootLocation)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cannot store file outside storage root");
        }

        try {
            Files.createDirectories(destinationFile.getParent());
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file");
        }

        String contentType = file.getContentType() != null
                ? file.getContentType()
                : "application/octet-stream";

        return new StoredFileInfo(cleanFilename, storageKey, contentType, file.getSize());
    }

    public Resource loadAsResource(String storageKey) {
        try {
            Path filePath = this.rootLocation.resolve(storageKey).normalize();
            if (!filePath.startsWith(this.rootLocation)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid storage key path");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Attached file not found on storage");
        } catch (MalformedURLException ex) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Attached file could not be read");
        }
    }

    public void deleteFile(String storageKey) {
        try {
            Path filePath = this.rootLocation.resolve(storageKey).normalize();
            if (filePath.startsWith(this.rootLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
            // Metadata deletion remains authoritative
        }
    }

    private String extractExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        if (dotIndex < 0 || dotIndex == filename.length() - 1) {
            return "";
        }
        return filename.substring(dotIndex + 1).toLowerCase(Locale.ROOT);
    }

    public record StoredFileInfo(
            String originalFilename,
            String storageKey,
            String contentType,
            Long fileSize
    ) {}
}