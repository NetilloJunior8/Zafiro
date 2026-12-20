package com.grupozafiro.dto;

public record LoginResponse(
        String token,
        String username,
        String email,
        String role,
        long expiresInMs,
        String storageProvider
) {}
