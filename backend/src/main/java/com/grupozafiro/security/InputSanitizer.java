package com.grupozafiro.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.regex.Pattern;

@Component
public class InputSanitizer {

    private static final Pattern HTML_TAGS = Pattern.compile("<[^>]*>");
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\r\n\t]]");
    private static final Pattern MULTI_SPACE = Pattern.compile("\\s{2,}");

    public String sanitizeText(String input) {
        if (input == null) {
            return null;
        }
        String cleaned = input.replace("\0", "");
        cleaned = CONTROL_CHARS.matcher(cleaned).replaceAll("");
        cleaned = HTML_TAGS.matcher(cleaned).replaceAll("");
        cleaned = MULTI_SPACE.matcher(cleaned.trim()).replaceAll(" ");
        return cleaned;
    }

    public String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    public String hashIp(String ip) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(("zafiro-ip-salt:" + (ip == null ? "unknown" : ip)).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest).substring(0, 24);
        } catch (NoSuchAlgorithmException e) {
            return "unknown-ip";
        }
    }
}
