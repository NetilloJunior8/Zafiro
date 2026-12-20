package com.grupozafiro.dto;

public record AdminDashboardDto(
        long totalVenues,
        long activePackages,
        long totalQuotes,
        long newQuotes,
        long confirmedQuotes,
        long blockedSecurityEvents
) {}
