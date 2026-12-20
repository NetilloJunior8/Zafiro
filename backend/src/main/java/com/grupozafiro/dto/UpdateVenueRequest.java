package com.grupozafiro.dto;

import jakarta.validation.constraints.*;

import java.util.List;

public record UpdateVenueRequest(
        @NotBlank @Size(min = 3, max = 120) String name,
        @NotBlank @Size(min = 3, max = 60) String shortName,
        @NotBlank @Size(min = 3, max = 180) String tagline,
        @NotBlank @Size(min = 10, max = 1000) String description,
        @NotBlank @Size(min = 5, max = 220) String address,
        @NotBlank @Size(min = 3, max = 100) String city,
        @NotBlank @Size(min = 7, max = 40) String phone,
        @NotBlank @Size(max = 260) String whatsappUrl,
        @NotBlank @Size(max = 60) String instagramHandle,
        @NotBlank @Size(max = 260) String instagramUrl,
        @NotBlank @Size(max = 360) String mapsUrl,
        @NotNull @Min(10) @Max(2000) Integer minCapacity,
        @NotNull @Min(10) @Max(2000) Integer maxCapacity,
        @NotBlank @Size(max = 120) String areaType,
        @NotBlank @Size(max = 400) String heroImageUrl,
        @NotNull List<@NotBlank @Size(max = 180) String> features
) {}
