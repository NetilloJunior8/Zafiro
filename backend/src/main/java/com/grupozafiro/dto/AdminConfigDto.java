package com.grupozafiro.dto;

public record AdminConfigDto(
        String databaseMode,
        String storageMode,
        boolean supabaseConnected
) {}
