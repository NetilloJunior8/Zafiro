package com.grupozafiro.security;

import com.grupozafiro.dto.ChallengeResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class BotDefenseService {

    private static final long CHALLENGE_TTL_MS = 15 * 60 * 1000L;
    private static final int DEFAULT_POW_DIFFICULTY = 12;

    private final byte[] secretBytes;
    private final long minSubmitMs;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, Long> consumedNonces = new ConcurrentHashMap<>();

    public BotDefenseService(
            @Value("${zafiro.security.challenge-secret}") String challengeSecret,
            @Value("${zafiro.security.min-submit-ms:2000}") long minSubmitMs
    ) {
        this.secretBytes = challengeSecret.getBytes(StandardCharsets.UTF_8);
        this.minSubmitMs = minSubmitMs;
    }

    public ChallengeResponse generateChallenge() {
        evictExpiredNonces();
        long issuedAt = Instant.now().toEpochMilli();
        String nonce = UUID.randomUUID().toString().replace("-", "");
        byte[] saltBytes = new byte[8];
        secureRandom.nextBytes(saltBytes);
        String powSalt = HexFormat.of().formatHex(saltBytes);

        String payload = nonce + ":" + issuedAt + ":" + powSalt + ":" + DEFAULT_POW_DIFFICULTY;
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(payloadB64);

        return new ChallengeResponse(
                payloadB64 + "." + signature,
                powSalt,
                DEFAULT_POW_DIFFICULTY,
                minSubmitMs
        );
    }

    public VerificationResult verifyChallenge(String token, String powNonce, String honeypotWebsite) {
        if (honeypotWebsite != null && !honeypotWebsite.isBlank()) {
            return VerificationResult.rejected("HONEYPOT_TRIGGERED", "Solicitud bloqueada por protección anti-bots.");
        }
        if (token == null || !token.contains(".")) {
            return VerificationResult.rejected("BOT_CHALLENGE_INVALID", "Token de verificación inválido.");
        }
        if (powNonce == null || powNonce.isBlank()) {
            return VerificationResult.rejected("BOT_POW_MISSING", "Verificación automática faltante.");
        }

        String[] parts = token.split("\\.", 2);
        String payloadB64 = parts[0];
        String providedSig = parts[1];
        String expectedSig = sign(payloadB64);

        if (!MessageDigest.isEqual(providedSig.getBytes(StandardCharsets.UTF_8), expectedSig.getBytes(StandardCharsets.UTF_8))) {
            return VerificationResult.rejected("BOT_CHALLENGE_TAMPERED", "Firma de seguridad inválida.");
        }

        String decoded;
        try {
            decoded = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return VerificationResult.rejected("BOT_CHALLENGE_MALFORMED", "Token de seguridad corrupto.");
        }

        String[] fields = decoded.split(":");
        if (fields.length != 4) {
            return VerificationResult.rejected("BOT_CHALLENGE_MALFORMED", "Estructura de verificación inválida.");
        }

        String nonce = fields[0];
        long issuedAt;
        String powSalt = fields[2];
        int difficulty;
        try {
            issuedAt = Long.parseLong(fields[1]);
            difficulty = Integer.parseInt(fields[3]);
        } catch (NumberFormatException ex) {
            return VerificationResult.rejected("BOT_CHALLENGE_MALFORMED", "Datos de verificación inválidos.");
        }

        long now = Instant.now().toEpochMilli();
        long elapsed = now - issuedAt;
        if (elapsed < 0 || elapsed > CHALLENGE_TTL_MS) {
            return VerificationResult.rejected("BOT_CHALLENGE_EXPIRED", "La sesión de seguridad expiró. Recarga e inténtalo de nuevo.");
        }
        if (elapsed < minSubmitMs) {
            return VerificationResult.rejected("BOT_FAST_SUBMISSION", "Envío demasiado rápido. Espera un momento y vuelve a intentar.");
        }
        if (!hasLeadingZeroBits(powSalt + ":" + powNonce.trim(), difficulty)) {
            return VerificationResult.rejected("BOT_POW_INVALID", "Verificación criptográfica anti-bots inválida.");
        }

        Long previous = consumedNonces.putIfAbsent(nonce, issuedAt + CHALLENGE_TTL_MS);
        if (previous != null) {
            return VerificationResult.rejected("BOT_CHALLENGE_REPLAY", "Este token de seguridad ya fue utilizado.");
        }

        return VerificationResult.ok();
    }

    public static boolean hasLeadingZeroBits(String input, int requiredZeroBits) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            int zeroBits = 0;
            for (byte b : hash) {
                int unsigned = b & 0xFF;
                if (unsigned == 0) {
                    zeroBits += 8;
                } else {
                    zeroBits += Integer.numberOfLeadingZeros(unsigned) - 24;
                    break;
                }
                if (zeroBits >= requiredZeroBits) {
                    return true;
                }
            }
            return zeroBits >= requiredZeroBits;
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception e) {
            throw new IllegalStateException("HMAC calculation failed", e);
        }
    }

    private void evictExpiredNonces() {
        long now = Instant.now().toEpochMilli();
        consumedNonces.entrySet().removeIf(entry -> entry.getValue() < now);
    }

    public record VerificationResult(boolean valid, String eventType, String message) {
        public static VerificationResult ok() {
            return new VerificationResult(true, null, null);
        }

        public static VerificationResult rejected(String eventType, String message) {
            return new VerificationResult(false, eventType, message);
        }
    }
}
