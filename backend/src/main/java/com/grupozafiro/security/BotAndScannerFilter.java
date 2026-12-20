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
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class BotAndScannerFilter extends OncePerRequestFilter {

    private static final List<String> BLOCKED_SCANNER_AGENTS = List.of(
            "sqlmap", "nikto", "nmap", "acunetix", "nessus", "masscan",
            "dirbuster", "gobuster", "wpscan", "nuclei", "zgrab", "openvas", "burpsuite"
    );

    private static final Pattern PROBE_PATTERN = Pattern.compile(
            "(?i)(union\\s+select|select\\s+\\*\\s+from|drop\\s+table|insert\\s+into|sleep\\s*\\(|benchmark\\s*\\(|<script|javascript:|\\.\\./|etc/passwd|xp_cmdshell|\\bor\\s+['\"]?1['\"]?\\s*=\\s*['\"]?1)"
    );

    private final SecurityAuditService auditService;
    private final InputSanitizer sanitizer;

    public BotAndScannerFilter(SecurityAuditService auditService, InputSanitizer sanitizer) {
        this.auditService = auditService;
        this.sanitizer = sanitizer;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String ip = sanitizer.extractClientIp(request);
        String ua = request.getHeader("User-Agent");
        if (ua != null) {
            String lowerUa = ua.toLowerCase(Locale.ROOT);
            for (String scanner : BLOCKED_SCANNER_AGENTS) {
                if (lowerUa.contains(scanner)) {
                    auditService.recordEvent("SCANNER_BLOCKED", "HIGH", ip, request.getRequestURI(), "Blocked UA: " + scanner);
                    rejectJson(response, HttpServletResponse.SC_FORBIDDEN, "Acceso denegado por política de seguridad.");
                    return;
                }
            }
        }

        String query = request.getQueryString();
        String uri = request.getRequestURI();
        if (containsProbe(uri) || containsProbe(query)) {
            auditService.recordEvent("INJECTION_PROBE_BLOCKED", "HIGH", ip, uri, "Suspicious URI or query probe blocked");
            rejectJson(response, HttpServletResponse.SC_BAD_REQUEST, "Parámetros de solicitud rechazados por seguridad.");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean containsProbe(String raw) {
        if (raw == null || raw.isBlank()) {
            return false;
        }
        String decoded;
        try {
            decoded = URLDecoder.decode(raw, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return true;
        }
        return PROBE_PATTERN.matcher(decoded).find();
    }

    private void rejectJson(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"status\":" + status + ",\"error\":\"Security Policy\",\"message\":\"" + message + "\"}");
    }
}
