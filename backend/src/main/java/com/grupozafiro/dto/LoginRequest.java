package com.grupozafiro.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(min = 3, max = 120) @JsonAlias("username") String email,
        @NotBlank @Size(min = 6, max = 100) String password
) {}
