package com.grupozafiro.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record CreateQuoteRequest(
        @NotBlank(message = "El salón es obligatorio")
        @Pattern(regexp = "^[a-z0-9-]{3,40}$", message = "Identificador de salón inválido")
        String venueSlug,

        Long packageId,

        @NotBlank(message = "Tu nombre es obligatorio")
        @Size(min = 2, max = 90, message = "El nombre debe tener entre 2 y 90 caracteres")
        String clientName,

        @NotBlank(message = "El teléfono o WhatsApp es obligatorio")
        @Pattern(regexp = "^[0-9+\\-\\s()]{8,22}$", message = "Ingresa un teléfono válido de 10 dígitos")
        String clientPhone,

        @Email(message = "Correo electrónico inválido")
        @Size(max = 120)
        String clientEmail,

        @NotBlank(message = "El tipo de evento es obligatorio")
        @Size(min = 3, max = 50)
        String eventType,

        @NotBlank(message = "La fecha del evento es obligatoria")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "Formato de fecha inválido (YYYY-MM-DD)")
        String eventDate,

        @NotNull(message = "La cantidad de invitados es obligatoria")
        @Min(value = 15, message = "Mínimo 15 invitados")
        @Max(value = 500, message = "Máximo 500 invitados")
        Integer guestCount,

        @Size(max = 12)
        List<Long> addonIds,

        @Size(max = 500, message = "Las notas no deben superar 500 caracteres")
        String notes,

        // Anti-bot honeypot: humans leave empty, bots fill it
        @Size(max = 120)
        String website,

        @NotBlank(message = "Token de seguridad requerido")
        @Size(max = 600)
        String challengeToken,

        @NotBlank(message = "Verificación criptográfica requerida")
        @Size(max = 64)
        String powNonce
) {}
