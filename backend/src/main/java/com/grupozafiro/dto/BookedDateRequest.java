package com.grupozafiro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BookedDateRequest(
        @NotBlank @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
        @NotBlank @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$") String eventDate,
        @NotBlank @Pattern(regexp = "^(RESERVED|BLOCKED)$") String status,
        @Size(max = 120) String note
) {}
