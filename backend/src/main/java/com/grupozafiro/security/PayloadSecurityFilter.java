package com.grupozafiro.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.regex.Pattern;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 3)
public class PayloadSecurityFilter extends OncePerRequestFilter {

    private static final int MAX_BODY_BYTES = 256 * 1024;
    private static final Set<String> INSPECTED_METHODS = Set.of("POST", "PUT", "PATCH");

    private static final Pattern DANGEROUS_PAYLOAD = Pattern.compile(
            "(?i)(<script\\b|javascript\\s*:|on(error|load|click|mouseover)\\s*=|union\\s+select|drop\\s+table|xp_cmdshell|sleep\\s*\\(|benchmark\\s*\\(|information_schema|into\\s+outfile)"
    );

    private final SecurityAuditService auditService;
    private final InputSanitizer sanitizer;

    public PayloadSecurityFilter(SecurityAuditService auditService, InputSanitizer sanitizer) {
        this.auditService = auditService;
        this.sanitizer = sanitizer;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();
        String contentType = request.getContentType();

        if (!path.startsWith("/api/")
                || path.equals("/api/v1/auth/login")
                || !INSPECTED_METHODS.contains(method)
                || contentType == null
                || !contentType.toLowerCase().contains("application/json")) {
            filterChain.doFilter(request, response);
            return;
        }

        byte[] bodyBytes = readLimitedBytes(request.getInputStream(), MAX_BODY_BYTES);
        if (bodyBytes == null) {
            auditService.recordEvent("PAYLOAD_TOO_LARGE", "MEDIUM", sanitizer.extractClientIp(request), path, "Exceeded 256KB JSON body limit");
            rejectJson(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE, "El tamaño de la solicitud excede el límite permitido.");
            return;
        }

        String rawBody = new String(bodyBytes, StandardCharsets.UTF_8);
        if (DANGEROUS_PAYLOAD.matcher(rawBody).find()) {
            auditService.recordEvent("PAYLOAD_PROBE_BLOCKED", "HIGH", sanitizer.extractClientIp(request), path, "Blocked suspicious SQLi/XSS pattern in JSON body");
            rejectJson(response, HttpServletResponse.SC_BAD_REQUEST, "Contenido rechazado por política de seguridad.");
            return;
        }

        filterChain.doFilter(new CachedBodyHttpServletRequest(request, bodyBytes), response);
    }

    private byte[] readLimitedBytes(InputStream in, int maxBytes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int total = 0;
        int read;
        while ((read = in.read(buf)) != -1) {
            total += read;
            if (total > maxBytes) {
                return null;
            }
            out.write(buf, 0, read);
        }
        return out.toByteArray();
    }

    private void rejectJson(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"status\":" + status + ",\"error\":\"Security Policy\",\"message\":\"" + message + "\"}");
    }

    private static final class CachedBodyHttpServletRequest extends HttpServletRequestWrapper {
        private final byte[] cachedBody;

        CachedBodyHttpServletRequest(HttpServletRequest request, byte[] cachedBody) {
            super(request);
            this.cachedBody = cachedBody;
        }

        @Override
        public ServletInputStream getInputStream() {
            ByteArrayInputStream bais = new ByteArrayInputStream(cachedBody);
            return new ServletInputStream() {
                @Override
                public boolean isFinished() {
                    return bais.available() == 0;
                }

                @Override
                public boolean isReady() {
                    return true;
                }

                @Override
                public void setReadListener(ReadListener readListener) {
                    // Synchronous stream
                }

                @Override
                public int read() {
                    return bais.read();
                }
            };
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }
}
