package com.grupozafiro.dto;

public record ApiError(
        String timestamp,
        int status,
        String error,
        String message,
        String correlationId
) {}
