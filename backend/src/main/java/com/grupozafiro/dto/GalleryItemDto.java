package com.grupozafiro.dto;

public record GalleryItemDto(
        Long id,
        String venueSlug,
        String venueName,
        String title,
        String caption,
        String eventType,
        String imageUrl,
        Boolean featured,
        Integer displayOrder
) {}
