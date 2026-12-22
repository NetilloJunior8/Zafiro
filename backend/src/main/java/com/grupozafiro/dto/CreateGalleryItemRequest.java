package com.grupozafiro.dto;

import jakarta.validation.constraints.*;

public record CreateGalleryItemRequest(
        @NotBlank @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
        @NotBlank @Size(min = 2, max = 110) String title,
        @NotBlank @Size(min = 2, max = 280) String caption,
        @NotBlank @Size(min = 2, max = 50) String eventType,
        @NotBlank @Size(max = 500)
        @Pattern(regexp = "^(/assets/|/api/v1/media/|https://).+$", message = "URL de imagen inválida.")
        String imageUrl,
        @NotNull Boolean featured,
        @NotNull Integer displayOrder
) {}
