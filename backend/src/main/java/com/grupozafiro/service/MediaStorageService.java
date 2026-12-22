package com.grupozafiro.service;

import com.grupozafiro.dto.UploadedMediaDto;
import com.grupozafiro.security.SecurityAuditService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.UUID;

@Service
public class MediaStorageService {

    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final java.util.regex.Pattern SAFE_FILENAME =
            java.util.regex.Pattern.compile("^[a-f0-9-]{36}\\.(jpg|png|webp)$");

    private final Path localDir;
    private final String supabaseUrl;
    private final String supabaseServiceKey;
    private final String supabaseBucket;
    private final SecurityAuditService auditService;
    private final HttpClient httpClient;

    public MediaStorageService(
            @Value("${zafiro.storage.local-dir:./uploads}") String localDir,
            @Value("${zafiro.supabase.url:}") String supabaseUrl,
            @Value("${zafiro.supabase.service-key:}") String supabaseServiceKey,
            @Value("${zafiro.supabase.storage-bucket:zafiro-media}") String supabaseBucket,
            SecurityAuditService auditService
    ) {
        this.localDir = Paths.get(localDir).toAbsolutePath().normalize();
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.supabaseServiceKey = supabaseServiceKey == null ? "" : supabaseServiceKey.trim();
        this.supabaseBucket = (supabaseBucket == null || supabaseBucket.isBlank()) ? "zafiro-media" : supabaseBucket.trim();
        this.auditService = auditService;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public boolean isSupabaseStorageEnabled() {
        return !supabaseUrl.isBlank() && !supabaseServiceKey.isBlank();
    }

    public String getStorageProviderName() {
        return isSupabaseStorageEnabled() ? "Supabase Storage" : "Local Seguro";
    }

    public UploadedMediaDto storeImage(MultipartFile file, String clientIp) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Selecciona una imagen válida para subir.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new BusinessRuleException("La imagen excede el límite máximo de 5 MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessRuleException("No se pudo leer el archivo enviado.");
        }

        if (bytes.length == 0 || bytes.length > MAX_FILE_BYTES) {
            throw new BusinessRuleException("La imagen excede el límite máximo de 5 MB.");
        }

        DetectedImage detected = detectMagicBytes(bytes);
        if (detected == null || !isDecodableValidImage(bytes, detected.ext)) {
            auditService.recordEvent(
                    "MALICIOUS_UPLOAD_BLOCKED",
                    "HIGH",
                    clientIp,
                    "/api/v1/admin/upload",
                    "Rejected non-image or corrupt file upload"
            );
            throw new BusinessRuleException("La imagen está dañada o no es un archivo JPG, PNG o WebP válido (mín. 64×64 px, máx. 5 MB).");
        }

        String filename = UUID.randomUUID() + "." + detected.ext;
        if (isSupabaseStorageEnabled()) {
            return uploadToSupabase(filename, detected.mime, bytes);
        }
        return saveLocally(filename, bytes);
    }

    public LoadedMedia loadLocalImage(String filename) {
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("Archivo no encontrado.");
        }
        Path target = localDir.resolve(filename).normalize();
        if (!target.startsWith(localDir) || !Files.exists(target) || !Files.isRegularFile(target)) {
            throw new ResourceNotFoundException("Archivo no encontrado.");
        }
        try {
            byte[] bytes = Files.readAllBytes(target);
            String mime = filename.endsWith(".png")
                    ? "image/png"
                    : filename.endsWith(".webp") ? "image/webp" : "image/jpeg";
            return new LoadedMedia(bytes, mime);
        } catch (IOException ex) {
            throw new ResourceNotFoundException("No se pudo leer el archivo.");
        }
    }

    private UploadedMediaDto saveLocally(String filename, byte[] bytes) {
        try {
            Files.createDirectories(localDir);
            Path tmp = localDir.resolve(filename + ".tmp").normalize();
            Path target = localDir.resolve(filename).normalize();
            if (!target.startsWith(localDir)) {
                throw new BusinessRuleException("Ruta de almacenamiento inválida.");
            }
            Files.write(tmp, bytes);
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            return new UploadedMediaDto("/api/v1/media/" + filename, filename, "local", bytes.length);
        } catch (IOException ex) {
            throw new BusinessRuleException("Error al guardar la imagen en el servidor.");
        }
    }

    private UploadedMediaDto uploadToSupabase(String filename, String mime, byte[] bytes) {
        try {
            String endpoint = supabaseUrl + "/storage/v1/object/" + supabaseBucket + "/" + filename;
            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(20))
                    .header("apikey", supabaseServiceKey)
                    .header("Content-Type", mime)
                    .header("x-upsert", "false");
            // Modern Supabase secret keys (sb_secret_...) are NOT JWTs and must be sent in apikey header only.
            boolean isLegacyJwt = !supabaseServiceKey.startsWith("sb_")
                    && supabaseServiceKey.chars().filter(c -> c == '.').count() == 2;
            if (isLegacyJwt) {
                reqBuilder.header("Authorization", "Bearer " + supabaseServiceKey);
            }
            HttpRequest request = reqBuilder
                    .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BusinessRuleException("Supabase Storage rechazó la carga de imagen (HTTP " + response.statusCode() + ").");
            }
            String publicUrl = supabaseUrl + "/storage/v1/object/public/" + supabaseBucket + "/" + filename;
            return new UploadedMediaDto(publicUrl, filename, "supabase", bytes.length);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BusinessRuleException("Se interrumpió la subida a Supabase Storage.");
        } catch (IOException ex) {
            throw new BusinessRuleException("No se pudo conectar con Supabase Storage.");
        }
    }

    private boolean isDecodableValidImage(byte[] bytes, String ext) {
        if ("webp".equals(ext)) {
            // Verify RIFF container size header is consistent and file has real WebP payload (> 30 bytes)
            if (bytes.length < 30) return false;
            int riffSize = (bytes[4] & 0xFF) | ((bytes[5] & 0xFF) << 8) | ((bytes[6] & 0xFF) << 16) | ((bytes[7] & 0xFF) << 24);
            return riffSize > 12 && riffSize <= bytes.length;
        }
        try (ByteArrayInputStream in = new ByteArrayInputStream(bytes)) {
            BufferedImage img = ImageIO.read(in);
            return img != null && img.getWidth() >= 1 && img.getHeight() >= 1 && img.getWidth() <= 10000 && img.getHeight() <= 10000;
        } catch (Exception ex) {
            return false;
        }
    }

    private DetectedImage detectMagicBytes(byte[] b) {
        // JPEG: FF D8 FF
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new DetectedImage("jpg", "image/jpeg");
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (b.length >= 8
                && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return new DetectedImage("png", "image/png");
        }
        // WebP: RIFF....WEBP
        if (b.length >= 12
                && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return new DetectedImage("webp", "image/webp");
        }
        return null;
    }

    private record DetectedImage(String ext, String mime) {}

    public record LoadedMedia(byte[] bytes, String mimeType) {}
}
