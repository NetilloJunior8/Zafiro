package com.grupozafiro.dto;

import java.util.List;

public record EventPackageDto(
        Long id,
        Long venueId,
        String venueSlug,
        String venueName,
        String name,
        String slug,
        String category,
        String badge,
        String subtitle,
        Double basePrice,
        Double depositAmount,
        Integer minGuests,
        Integer maxGuests,
        Integer durationHours,
        List<String> includes,
        Boolean highlighted,
        Boolean active,
        Integer displayOrder
) {}
