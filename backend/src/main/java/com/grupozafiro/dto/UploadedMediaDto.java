package com.grupozafiro.dto;

public record UploadedMediaDto(
        String url,
        String filename,
        String storage,
        long sizeBytes
) {}
