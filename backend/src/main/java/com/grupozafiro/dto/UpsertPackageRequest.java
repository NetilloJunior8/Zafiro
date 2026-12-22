package com.grupozafiro.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record UpsertPackageRequest(
        @NotBlank(message = "Selecciona la sede del paquete.")
        @Pattern(regexp = "^[a-z0-9-]{3,40}$", message = "Sede inválida.")
        String venueSlug,
        @NotBlank(message = "El nombre del paquete es obligatorio.")
        @Size(min = 2, max = 100, message = "El nombre debe tener entre 2 y 100 caracteres.")
        String name,
        @NotBlank(message = "La categoría es obligatoria.")
        @Size(min = 2, max = 60, message = "La categoría debe tener entre 2 y 60 caracteres.")
        String category,
        @Size(max = 60, message = "La etiqueta no debe exceder 60 caracteres.")
        String badge,
        @NotBlank(message = "La descripción corta es obligatoria.")
        @Size(min = 2, max = 220, message = "La descripción debe tener entre 2 y 220 caracteres.")
        String subtitle,
        @NotNull(message = "Ingresa el precio base.")
        @PositiveOrZero(message = "El precio base no puede ser negativo.")
        Double basePrice,
        @NotNull(message = "Ingresa el monto de apartado.")
        @PositiveOrZero(message = "El apartado no puede ser negativo.")
        Double depositAmount,
        @NotNull(message = "Ingresa el mínimo de invitados.")
        @Min(value = 1, message = "El mínimo de invitados debe ser al menos 1.")
        @Max(value = 2000, message = "El máximo permitido es 2000 invitados.")
        Integer minGuests,
        @NotNull(message = "Ingresa el máximo de invitados.")
        @Min(value = 1, message = "El máximo de invitados debe ser al menos 1.")
        @Max(value = 2000, message = "El máximo permitido es 2000 invitados.")
        Integer maxGuests,
        @NotNull(message = "Ingresa las horas de duración.")
        @Min(value = 1, message = "La duración mínima es 1 hora.")
        @Max(value = 48, message = "La duración máxima es 48 horas.")
        Integer durationHours,
        @NotEmpty(message = "Agrega al menos una prestación incluida.")
        @Size(max = 30, message = "Máximo 30 prestaciones por paquete.")
        List<@NotBlank @Size(max = 220) String> includes,
        @NotNull Boolean highlighted,
        @NotNull Boolean active,
        @NotNull Integer displayOrder
) {}
