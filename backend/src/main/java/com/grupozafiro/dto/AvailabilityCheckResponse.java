package com.grupozafiro.dto;

import java.util.List;

public record AvailabilityCheckResponse(
        String venueSlug,
        String date,
        boolean available,
        String status,
        String message
) {}
