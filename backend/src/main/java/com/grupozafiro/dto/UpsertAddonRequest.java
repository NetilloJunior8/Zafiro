package com.grupozafiro.dto;

import jakarta.validation.constraints.*;

public record UpsertAddonRequest(
        @Pattern(regexp = "^[a-z0-9-]{0,40}$") String venueSlug,
        @NotBlank @Size(min = 3, max = 90) String name,
        @NotBlank @Size(min = 3, max = 220) String description,
        @NotNull @PositiveOrZero Double price,
        @NotBlank @Pattern(regexp = "^(FLAT|PER_GUEST)$") String pricingType,
        @NotBlank @Size(min = 2, max = 40) String category,
        @NotNull Boolean active
) {}
