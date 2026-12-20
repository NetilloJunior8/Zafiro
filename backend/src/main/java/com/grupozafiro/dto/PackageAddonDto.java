package com.grupozafiro.dto;

public record PackageAddonDto(
        Long id,
        String venueSlug,
        String name,
        String description,
        Double price,
        String pricingType,
        String category,
        Boolean active
) {}
