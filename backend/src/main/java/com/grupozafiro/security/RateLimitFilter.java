package com.grupozafiro.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 2)
public class RateLimitFilter extends OncePerRequestFilter {

    private final SecurityAuditService auditService;
    private final InputSanitizer sanitizer;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    public RateLimitFilter(SecurityAuditService auditService, InputSanitizer sanitizer) {
        this.auditService = auditService;
        this.sanitizer = sanitizer;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        if (!path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        Rule rule = resolveRule(request.getMethod(), path);
        String ip = sanitizer.extractClientIp(request);
        String key = rule.bucket + ":" + sanitizer.hashIp(ip);

        long now = Instant.now().toEpochMilli();
        if (counters.size() > 5000) {
            counters.entrySet().removeIf(e -> now - e.getValue().windowStartMs > 15 * 60 * 1000L);
        }

        WindowCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || (now - existing.windowStartMs) >= rule.windowMs) {
                return new WindowCounter(now, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        if (counter.count.get() > rule.limit) {
            long retryAfterSec = Math.max(1L, (rule.windowMs - (now - counter.windowStartMs)) / 1000L);
            response.setHeader("Retry-After", String.valueOf(retryAfterSec));
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            auditService.recordEvent("RATE_LIMIT_EXCEEDED", "MEDIUM", ip, path, "Exceeded " + rule.limit + " req in bucket " + rule.bucket);
            response.getWriter().write("{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Demasiadas solicitudes. Intenta de nuevo en unos minutos.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Rule resolveRule(String method, String path) {
        if ("POST".equalsIgnoreCase(method) && path.equals("/api/v1/quotes")) {
            return new Rule("quotes-post", 5, 10 * 60 * 1000L);
        }
        if ("POST".equalsIgnoreCase(method) && path.equals("/api/v1/auth/login")) {
            return new Rule("auth-login", 5, 15 * 60 * 1000L);
        }
        if ("POST".equalsIgnoreCase(method) && path.equals("/api/v1/admin/upload")) {
            return new Rule("admin-upload", 30, 60 * 1000L);
        }
        if ("GET".equalsIgnoreCase(method) && path.startsWith("/api/v1/media/")) {
            return new Rule("media-read", 240, 60 * 1000L);
        }
        return new Rule("api-general", 120, 60 * 1000L);
    }

    public void resetBucketsForTests() {
        counters.clear();
    }

    private record Rule(String bucket, int limit, long windowMs) {}

    private static final class WindowCounter {
        final long windowStartMs;
        final AtomicInteger count;

        WindowCounter(long windowStartMs, AtomicInteger count) {
            this.windowStartMs = windowStartMs;
            this.count = count;
        }
    }
}
