package com.grupozafiro.dto;

public record AdminUserDto(
        Long id,
        String email,
        String username,
        String role,
        Integer failedAttempts
) {}
