package com.grupozafiro.dto;

import java.util.List;

public record QuoteResponse(
        Long id,
        String referenceCode,
        String venueSlug,
        String venueName,
        String packageName,
        String clientName,
        String clientPhone,
        String clientEmail,
        String eventType,
        String eventDate,
        Integer guestCount,
        List<String> selectedAddonNames,
        Double estimatedTotal,
        String notes,
        String status,
        String whatsappMessageUrl,
        String createdAt
) {}
