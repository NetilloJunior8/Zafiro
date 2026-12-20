package com.grupozafiro.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record UpsertPackageRequest(
        @NotBlank @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
        @NotBlank @Size(min = 3, max = 80) String name,
        @NotBlank @Size(min = 3, max = 40) String category,
        @Size(max = 40) String badge,
        @NotBlank @Size(min = 3, max = 140) String subtitle,
        @NotNull @Positive Double basePrice,
        @NotNull @PositiveOrZero Double depositAmount,
        @NotNull @Min(10) @Max(500) Integer minGuests,
        @NotNull @Min(10) @Max(500) Integer maxGuests,
        @NotNull @Min(1) @Max(24) Integer durationHours,
        @NotEmpty @Size(max = 20) List<@NotBlank @Size(max = 120) String> includes,
        @NotNull Boolean highlighted,
        @NotNull Boolean active,
        @NotNull Integer displayOrder
) {}
