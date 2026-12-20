package com.grupozafiro.controller;

import com.grupozafiro.dto.*;
import com.grupozafiro.security.BotDefenseService;
import com.grupozafiro.service.CatalogService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Validated
public class PublicCatalogController {

    private final CatalogService catalogService;
    private final BotDefenseService botDefenseService;

    public PublicCatalogController(CatalogService catalogService, BotDefenseService botDefenseService) {
        this.catalogService = catalogService;
        this.botDefenseService = botDefenseService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP", "service", "Grupo Zafiro API", "timestamp", Instant.now().toString());
    }

    @GetMapping("/venues")
    public List<VenueDto> listVenues() {
        return catalogService.getAllVenues();
    }

    @GetMapping("/venues/{slug}")
    public VenueDto getVenue(@PathVariable @Pattern(regexp = "^[a-z0-9-]{3,40}$") String slug) {
        return catalogService.getVenueBySlug(slug);
    }

    @GetMapping("/packages")
    public List<EventPackageDto> listPackages(
            @RequestParam(required = false) @Pattern(regexp = "^[a-z0-9-]{0,40}$") String venueSlug,
            @RequestParam(required = false) String category
    ) {
        return catalogService.getPackages(venueSlug, category);
    }

    @GetMapping("/addons")
    public List<PackageAddonDto> listAddons(
            @RequestParam(required = false) @Pattern(regexp = "^[a-z0-9-]{0,40}$") String venueSlug
    ) {
        return catalogService.getAddons(venueSlug);
    }

    @GetMapping("/gallery")
    public List<GalleryItemDto> listGallery(
            @RequestParam(required = false) @Pattern(regexp = "^[a-z0-9-]{0,40}$") String venueSlug
    ) {
        return catalogService.getGallery(venueSlug);
    }

    @GetMapping("/availability")
    public MonthAvailabilityResponse getMonthAvailability(
            @RequestParam @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
            @RequestParam @Min(2024) @Max(2035) int year,
            @RequestParam @Min(1) @Max(12) int month
    ) {
        return catalogService.getMonthAvailability(venueSlug, year, month);
    }

    @GetMapping("/availability/check")
    public AvailabilityCheckResponse checkDateAvailability(
            @RequestParam @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
            @RequestParam @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$") String date
    ) {
        return catalogService.checkDateAvailability(venueSlug, date);
    }

    @GetMapping("/security/challenge")
    public ChallengeResponse getChallenge() {
        return botDefenseService.generateChallenge();
    }

    @GetMapping("/security/status")
    public Map<String, Object> securityStatus() {
        return Map.of(
                "shieldActive", true,
                "database", "SQLite WAL",
                "layers", List.of(
                        "HMAC-SHA256 + Proof-of-Work",
                        "Anti-SQLi JPA + WAF de Payloads",
                        "Rate Limiting por IP",
                        "Cabeceras CSP / X-Frame-Options",
                        "JWT + BCrypt (Fuerza 12)"
                )
        );
    }
}
