package com.grupozafiro.dto;

import java.util.List;

public record MonthAvailabilityResponse(
        String venueSlug,
        int year,
        int month,
        List<String> occupiedDates
) {}
