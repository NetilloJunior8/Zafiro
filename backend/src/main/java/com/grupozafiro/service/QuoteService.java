package com.grupozafiro.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.grupozafiro.dto.CreateQuoteRequest;
import com.grupozafiro.dto.QuoteResponse;
import com.grupozafiro.entity.EventPackage;
import com.grupozafiro.entity.PackageAddon;
import com.grupozafiro.entity.QuoteRequest;
import com.grupozafiro.entity.Venue;
import com.grupozafiro.repository.EventPackageRepository;
import com.grupozafiro.repository.PackageAddonRepository;
import com.grupozafiro.repository.QuoteRequestRepository;
import com.grupozafiro.repository.VenueRepository;
import com.grupozafiro.security.BotDefenseService;
import com.grupozafiro.security.InputSanitizer;
import com.grupozafiro.security.SecurityAuditService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

@Service
public class QuoteService {

    private static final String OWNER_WHATSAPP_NUMBER = "526671984514";
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final VenueRepository venueRepository;
    private final EventPackageRepository packageRepository;
    private final PackageAddonRepository addonRepository;
    private final QuoteRequestRepository quoteRepository;
    private final BotDefenseService botDefenseService;
    private final SecurityAuditService auditService;
    private final InputSanitizer sanitizer;
    private final ObjectMapper objectMapper;
    private final SecureRandom random = new SecureRandom();

    public QuoteService(
            VenueRepository venueRepository,
            EventPackageRepository packageRepository,
            PackageAddonRepository addonRepository,
            QuoteRequestRepository quoteRepository,
            BotDefenseService botDefenseService,
            SecurityAuditService auditService,
            InputSanitizer sanitizer,
            ObjectMapper objectMapper
    ) {
        this.venueRepository = venueRepository;
        this.packageRepository = packageRepository;
        this.addonRepository = addonRepository;
        this.quoteRepository = quoteRepository;
        this.botDefenseService = botDefenseService;
        this.auditService = auditService;
        this.sanitizer = sanitizer;
        this.objectMapper = objectMapper;
    }

    public QuoteResponse createQuote(CreateQuoteRequest req, String clientIp) {
        var check = botDefenseService.verifyChallenge(req.challengeToken(), req.powNonce(), req.website());
        if (!check.valid()) {
            auditService.recordEvent(check.eventType(), "HIGH", clientIp, "/api/v1/quotes", check.message());
            throw new SecurityValidationException(check.message());
        }

        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));

        LocalDate eventDate;
        try {
            eventDate = LocalDate.parse(req.eventDate());
        } catch (DateTimeParseException ex) {
            throw new BusinessRuleException("Fecha de evento inválida.");
        }
        if (eventDate.isBefore(LocalDate.now())) {
            throw new BusinessRuleException("La fecha del evento debe ser hoy o posterior.");
        }

        if (req.guestCount() > venue.getMaxCapacity()) {
            throw new BusinessRuleException("La capacidad máxima de " + venue.getShortName() + " es de " + venue.getMaxCapacity() + " invitados.");
        }

        EventPackage selectedPackage = null;
        double estimatedTotal = 0.0;
        if (req.packageId() != null) {
            selectedPackage = packageRepository.findById(req.packageId())
                    .orElseThrow(() -> new ResourceNotFoundException("Paquete seleccionado no encontrado."));
            if (!selectedPackage.getVenue().getId().equals(venue.getId())) {
                throw new BusinessRuleException("El paquete seleccionado no pertenece al salón elegido.");
            }
            estimatedTotal += selectedPackage.getBasePrice();
        } else {
            // Base estimation when client requests a custom quote without selecting a preset package
            estimatedTotal += Math.max(venue.getMinCapacity(), req.guestCount()) * 210.0;
        }

        List<String> addonNames = new ArrayList<>();
        if (req.addonIds() != null && !req.addonIds().isEmpty()) {
            List<PackageAddon> addons = addonRepository.findAllById(req.addonIds());
            for (PackageAddon addon : addons) {
                if (Boolean.TRUE.equals(addon.getActive())
                        && (addon.getVenue() == null || addon.getVenue().getId().equals(venue.getId()))) {
                    addonNames.add(addon.getName());
                    if ("PER_GUEST".equalsIgnoreCase(addon.getPricingType())) {
                        estimatedTotal += addon.getPrice() * req.guestCount();
                    } else {
                        estimatedTotal += addon.getPrice();
                    }
                }
            }
        }

        QuoteRequest entity = new QuoteRequest();
        entity.setReferenceCode(generateReferenceCode());
        entity.setVenue(venue);
        entity.setEventPackage(selectedPackage);
        entity.setClientName(sanitizer.sanitizeText(req.clientName()));
        entity.setClientPhone(sanitizer.sanitizeText(req.clientPhone()));
        entity.setClientEmail(req.clientEmail() != null ? sanitizer.sanitizeText(req.clientEmail()) : null);
        entity.setEventType(sanitizer.sanitizeText(req.eventType()));
        entity.setEventDate(req.eventDate());
        entity.setGuestCount(req.guestCount());
        entity.setSelectedAddonsJson(writeJson(addonNames));
        entity.setEstimatedTotal(estimatedTotal);
        entity.setNotes(req.notes() != null ? sanitizer.sanitizeText(req.notes()) : null);
        entity.setStatus("NUEVA");
        entity.setClientIpHash(sanitizer.hashIp(clientIp));
        entity.setCreatedAt(Instant.now().toString());

        QuoteRequest saved = quoteRepository.save(entity);
        return toResponse(saved);
    }

    public QuoteResponse toResponse(QuoteRequest q) {
        List<String> addonNames = readStringList(q.getSelectedAddonsJson());
        String packageName = q.getEventPackage() != null ? q.getEventPackage().getName() : "Cotización Personalizada";
        return new QuoteResponse(
                q.getId(),
                q.getReferenceCode(),
                q.getVenue().getSlug(),
                q.getVenue().getShortName(),
                packageName,
                q.getClientName(),
                q.getClientPhone(),
                q.getClientEmail(),
                q.getEventType(),
                q.getEventDate(),
                q.getGuestCount(),
                addonNames,
                q.getEstimatedTotal(),
                q.getNotes(),
                q.getStatus(),
                buildWhatsAppUrl(q, packageName, addonNames),
                q.getCreatedAt()
        );
    }

    private String buildWhatsAppUrl(QuoteRequest q, String packageName, List<String> addons) {
        NumberFormat mxn = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("es-MX"));
        StringBuilder msg = new StringBuilder();
        msg.append("Hola Grupo Zafiro 👋\n")
                .append("Acabo de registrar mi cotización *").append(q.getReferenceCode()).append("*:\n")
                .append("• Salón: ").append(q.getVenue().getName()).append("\n")
                .append("• Paquete: ").append(packageName).append("\n")
                .append("• Evento: ").append(q.getEventType()).append("\n")
                .append("• Fecha: ").append(q.getEventDate()).append("\n")
                .append("• Invitados: ").append(q.getGuestCount()).append("\n");
        if (!addons.isEmpty()) {
            msg.append("• Extras: ").append(String.join(", ", addons)).append("\n");
        }
        msg.append("• Total estimado: ").append(mxn.format(q.getEstimatedTotal())).append(" MXN\n")
                .append("• Nombre: ").append(q.getClientName());

        return "https://wa.me/" + OWNER_WHATSAPP_NUMBER + "?text=" + URLEncoder.encode(msg.toString(), StandardCharsets.UTF_8);
    }

    private String generateReferenceCode() {
        StringBuilder sb = new StringBuilder("ZAF-");
        for (int i = 0; i < 6; i++) {
            sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private String writeJson(List<String> list) {
        try {
            return objectMapper.writeValueAsString(list);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<String> readStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
