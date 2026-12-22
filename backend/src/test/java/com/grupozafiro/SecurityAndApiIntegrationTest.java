package com.grupozafiro;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.grupozafiro.security.BotDefenseService;
import com.grupozafiro.security.RateLimitFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndApiIntegrationTest {

    // Minimal valid 1x1 PNG (starts with 89 50 4E 47 0D 0A 1A 0A)
    private static final byte[] TINY_PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    );

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitFilter rateLimitFilter;

    @BeforeEach
    void resetRateLimits() {
        rateLimitFilter.resetBucketsForTests();
    }

    @Test
    void catalogEndpointsReturnThreeVenuesPackagesAddonsAndGallery() throws Exception {
        mockMvc.perform(get("/api/v1/venues"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(header().exists("Content-Security-Policy"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mockMvc.perform(get("/api/v1/packages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(11));

        mockMvc.perform(get("/api/v1/addons"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8));

        mockMvc.perform(get("/api/v1/gallery"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(16));

        mockMvc.perform(get("/api/v1/venues/piscina-zafiro"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("piscina-zafiro"))
                .andExpect(jsonPath("$.logoUrl").value("/assets/images/logos/piscina-original.png"));
    }

    @Test
    void blocksSqlInjectionProbesAndScannerUserAgents() throws Exception {
        mockMvc.perform(get("/api/v1/packages")
                        .queryParam("venueSlug", "imperio-zafiro' OR '1'='1"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/packages")
                        .queryParam("category", "'; DROP TABLE venues;--"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/venues")
                        .header("User-Agent", "sqlmap/1.7.11#stable"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/venues"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        // Verify WAF JSON payload security filter blocks XSS/SQLi probes in request body
        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clientName\":\"<script>alert(1)</script>\",\"venueSlug\":\"imperio-zafiro\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notes\":\"UNION SELECT password FROM admin_users\",\"venueSlug\":\"imperio-zafiro\"}"))
                .andExpect(status().isBadRequest());

        // Path traversal on media endpoint blocked/not found
        mockMvc.perform(get("/api/v1/media/not-a-valid-uuid.jpg"))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsBotHoneypotFastSubmitInvalidPowAndTokenReplay() throws Exception {
        MvcResult challengeResult = mockMvc.perform(get("/api/v1/security/challenge"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode challenge = objectMapper.readTree(challengeResult.getResponse().getContentAsString());
        String token = challenge.get("challengeToken").asText();
        String powSalt = challenge.get("powSalt").asText();
        int difficulty = challenge.get("powDifficulty").asInt();
        String powNonce = solvePow(powSalt, difficulty);
        String futureDate = LocalDate.now().plusDays(45).toString();

        Map<String, Object> fastBody = buildQuotePayload("piscina-zafiro", futureDate, "", token, powNonce);
        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fastBody)))
                .andExpect(status().isForbidden());

        Map<String, Object> honeypotBody = buildQuotePayload("piscina-zafiro", futureDate, "https://spam-bot.example", token, powNonce);
        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(honeypotBody)))
                .andExpect(status().isForbidden());

        Thread.sleep(2100);

        Map<String, Object> badPowBody = buildQuotePayload("piscina-zafiro", futureDate, "", token, "invalid-nonce");
        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPowBody)))
                .andExpect(status().isForbidden());

        Map<String, Object> validBody = buildQuotePayload("piscina-zafiro", futureDate, "", token, powNonce);
        validBody.put("clientName", "<b>María Fernanda</b>");
        MvcResult createdResult = mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.referenceCode").isNotEmpty())
                .andExpect(jsonPath("$.clientName").value("María Fernanda"))
                .andExpect(jsonPath("$.venueSlug").value("piscina-zafiro"))
                .andReturn();
        assertThat(createdResult.getResponse().getContentAsString()).doesNotContain("<b>");

        mockMvc.perform(post("/api/v1/quotes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validBody)))
                .andExpect(status().isForbidden());
    }

    @Test
    void enforcesEmailLoginVenueEditSecureUploadAndRateLimiting() throws Exception {
        mockMvc.perform(get("/api/v1/admin/dashboard"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/venues"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/users"))
                .andExpect(status().isUnauthorized());

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@grupozafiro.mx",
                                "password", "ZafiroAdmin2026!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.email").value("admin@grupozafiro.mx"))
                .andReturn();

        String jwt = objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVenues").value(3))
                .andExpect(jsonPath("$.activePackages").value(11));

        mockMvc.perform(get("/api/v1/admin/config")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.storageMode").isNotEmpty());

        // Upload real PNG -> 201 + retrievable with nosniff
        MockMultipartFile validPng = new MockMultipartFile("file", "salon.png", "image/png", TINY_PNG);
        MvcResult uploadRes = mockMvc.perform(multipart("/api/v1/admin/upload")
                        .file(validPng)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.startsWith("/api/v1/media/")))
                .andReturn();
        String mediaUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("url").asText();

        mockMvc.perform(get(mediaUrl))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().contentType("image/png"));

        // Reject disguised malicious script renamed as .jpg
        MockMultipartFile fakeJpg = new MockMultipartFile(
                "file",
                "evil.jpg",
                "image/jpeg",
                "<?php echo 'hack'; ?>".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/v1/admin/upload")
                        .file(fakeJpg)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isBadRequest());

        // Verify venue edit endpoint
        MvcResult venuesRes = mockMvc.perform(get("/api/v1/admin/venues")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode piscinaNode = null;
        for (JsonNode v : objectMapper.readTree(venuesRes.getResponse().getContentAsString())) {
            if ("piscina-zafiro".equals(v.get("slug").asText())) {
                piscinaNode = v;
                break;
            }
        }
        assertThat(piscinaNode).isNotNull();
        long piscinaId = piscinaNode.get("id").asLong();
        mockMvc.perform(put("/api/v1/admin/venues/" + piscinaId)
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("name", piscinaNode.get("name").asText()),
                                Map.entry("shortName", piscinaNode.get("shortName").asText()),
                                Map.entry("tagline", "Alberca privada y área refrigerada renovada"),
                                Map.entry("description", piscinaNode.get("description").asText()),
                                Map.entry("address", piscinaNode.get("address").asText()),
                                Map.entry("city", piscinaNode.get("city").asText()),
                                Map.entry("phone", piscinaNode.get("phone").asText()),
                                Map.entry("whatsappUrl", piscinaNode.get("whatsappUrl").asText()),
                                Map.entry("instagramHandle", piscinaNode.get("instagramHandle").asText()),
                                Map.entry("instagramUrl", piscinaNode.get("instagramUrl").asText()),
                                Map.entry("mapsUrl", piscinaNode.get("mapsUrl").asText()),
                                Map.entry("minCapacity", 30),
                                Map.entry("maxCapacity", 120),
                                Map.entry("areaType", piscinaNode.get("areaType").asText()),
                                Map.entry("heroImageUrl", piscinaNode.get("heroImageUrl").asText()),
                                Map.entry("features", List.of("Alberca privada", "Salón refrigerado"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tagline").value("Alberca privada y área refrigerada renovada"));

        // Verify Jani's admin account works with both email and username, plus gallery & package CRUD
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "jani@grupozafiro.mx",
                                "password", "JaniZafiro2026!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("jani"))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        MvcResult galleryCreate = mockMvc.perform(post("/api/v1/admin/gallery")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "venueSlug", "imperio-zafiro",
                                "title", "Montaje Especial Jani",
                                "caption", "Prueba de tamaño editorial 16:10",
                                "eventType", "Boda",
                                "imageUrl", mediaUrl,
                                "featured", true,
                                "displayOrder", 25
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imageUrl").value(mediaUrl))
                .andReturn();
        long createdGalleryId = objectMapper.readTree(galleryCreate.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/v1/admin/gallery/" + createdGalleryId)
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "venueSlug", "piscina-zafiro",
                                "title", "Montaje Actualizado Jani",
                                "caption", "Formato vertical lookbook",
                                "eventType", "Pool Party",
                                "imageUrl", mediaUrl,
                                "featured", false,
                                "displayOrder", 26
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Montaje Actualizado Jani"))
                .andExpect(jsonPath("$.featured").value(false));

        mockMvc.perform(delete("/api/v1/admin/gallery/" + createdGalleryId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isNoContent());

        // Reject package when maxGuests < minGuests with clean 400 error
        mockMvc.perform(post("/api/v1/admin/packages")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("venueSlug", "imperio-zafiro"),
                                Map.entry("name", "Paquete Inválido"),
                                Map.entry("category", "Bodas"),
                                Map.entry("badge", "Editable"),
                                Map.entry("subtitle", "Prueba de validación"),
                                Map.entry("basePrice", 25000.0),
                                Map.entry("depositAmount", 4000.0),
                                Map.entry("minGuests", 200),
                                Map.entry("maxGuests", 100),
                                Map.entry("durationHours", 5),
                                Map.entry("includes", List.of("Renta de espacio")),
                                Map.entry("highlighted", false),
                                Map.entry("active", true),
                                Map.entry("displayOrder", 12)
                        ))))
                .andExpect(status().isBadRequest());

        // Verify staff user creation & deletion
        MvcResult createStaff = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "editor@grupozafiro.mx",
                                "password", "EditorSeguro2026!",
                                "role", "EDITOR"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("editor@grupozafiro.mx"))
                .andReturn();
        long staffId = objectMapper.readTree(createStaff.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(delete("/api/v1/admin/users/" + staffId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isNoContent());

        // Verify login brute-force rate limit
        for (int i = 0; i < 4; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("email", "admin@grupozafiro.mx", "password", "wrongpass123"))));
        }
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "admin@grupozafiro.mx", "password", "wrongpass123"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    private Map<String, Object> buildQuotePayload(String venueSlug, String date, String website, String token, String powNonce) {
        java.util.HashMap<String, Object> map = new java.util.HashMap<>();
        map.put("venueSlug", venueSlug);
        map.put("clientName", "Carlos Mendoza");
        map.put("clientPhone", "6671984514");
        map.put("clientEmail", "carlos@ejemplo.com");
        map.put("eventType", "Pool Party");
        map.put("eventDate", date);
        map.put("guestCount", 80);
        map.put("addonIds", List.of(1L));
        map.put("notes", "Nos interesa alberca y área refrigerada.");
        map.put("website", website);
        map.put("challengeToken", token);
        map.put("powNonce", powNonce);
        return map;
    }

    private String solvePow(String salt, int difficulty) {
        long counter = 0;
        while (true) {
            String candidate = Long.toString(counter, 36);
            if (BotDefenseService.hasLeadingZeroBits(salt + ":" + candidate, difficulty)) {
                return candidate;
            }
            counter++;
        }
    }
}
