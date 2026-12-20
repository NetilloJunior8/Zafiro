package com.grupozafiro.security;

import com.grupozafiro.entity.SecurityEvent;
import com.grupozafiro.repository.SecurityEventRepository;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class SecurityAuditService {

    private final SecurityEventRepository repository;
    private final InputSanitizer sanitizer;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "zafiro-security-audit");
        t.setDaemon(true);
        return t;
    });

    public SecurityAuditService(SecurityEventRepository repository, InputSanitizer sanitizer) {
        this.repository = repository;
        this.sanitizer = sanitizer;
    }

    public void recordEvent(String eventType, String severity, String rawIp, String path, String details) {
        final String ipHash = sanitizer.hashIp(rawIp);
        final String cleanPath = truncate(sanitizer.sanitizeText(path), 160);
        final String cleanDetails = truncate(sanitizer.sanitizeText(details), 320);
        final String now = Instant.now().toString();

        executor.submit(() -> {
            try {
                SecurityEvent event = new SecurityEvent();
                event.setEventType(eventType);
                event.setSeverity(severity);
                event.setIpHash(ipHash);
                event.setPath(cleanPath);
                event.setDetails(cleanDetails);
                event.setCreatedAt(now);
                repository.save(event);
            } catch (Exception ignored) {
                // Never allow audit logging failures to crash request processing
            }
        });
    }

    @PreDestroy
    public void shutdown() {
        executor.shutdownNow();
    }

    private String truncate(String val, int max) {
        if (val == null) return "";
        return val.length() <= max ? val : val.substring(0, max);
    }
}
