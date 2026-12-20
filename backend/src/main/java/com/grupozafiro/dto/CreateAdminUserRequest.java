package com.grupozafiro.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateAdminUserRequest(
        @NotBlank @Email @Size(max = 120) String email,
        @NotBlank @Size(min = 10, max = 100) String password,
        @NotBlank @Pattern(regexp = "ADMIN|EDITOR") String role
) {}
