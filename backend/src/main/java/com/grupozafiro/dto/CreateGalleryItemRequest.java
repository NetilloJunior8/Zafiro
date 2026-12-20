package com.grupozafiro.dto;

import jakarta.validation.constraints.*;

public record CreateGalleryItemRequest(
        @NotBlank @Pattern(regexp = "^[a-z0-9-]{3,40}$") String venueSlug,
        @NotBlank @Size(min = 3, max = 90) String title,
        @NotBlank @Size(min = 3, max = 240) String caption,
        @NotBlank @Size(min = 2, max = 40) String eventType,
        @NotBlank @Size(max = 300)
        @Pattern(regexp = "^(/assets/|https://).+$", message = "URL de imagen inválida")
        String imageUrl,
        @NotNull Boolean featured,
        @NotNull Integer displayOrder
) {}
