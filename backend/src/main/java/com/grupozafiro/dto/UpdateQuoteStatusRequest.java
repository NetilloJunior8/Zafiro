package com.grupozafiro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateQuoteStatusRequest(
        @NotBlank
        @Pattern(regexp = "^(NUEVA|CONTACTADA|CONFIRMADA|CANCELADA)$", message = "Estado inválido")
        String status
) {}
