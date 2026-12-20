package com.grupozafiro.dto;

import java.util.List;

public record VenueDto(
        Long id,
        String slug,
        String name,
        String shortName,
        String tagline,
        String description,
        String address,
        String city,
        String phone,
        String whatsappUrl,
        String instagramHandle,
        String instagramUrl,
        String mapsUrl,
        Integer minCapacity,
        Integer maxCapacity,
        String areaType,
        String themePrimary,
        String themeAccent,
        String themeSurface,
        String logoUrl,
        String heroImageUrl,
        List<String> features
) {}
