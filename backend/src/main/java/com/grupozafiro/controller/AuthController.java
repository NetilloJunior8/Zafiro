package com.grupozafiro.controller;

import com.grupozafiro.dto.LoginRequest;
import com.grupozafiro.dto.LoginResponse;
import com.grupozafiro.security.InputSanitizer;
import com.grupozafiro.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AdminService adminService;
    private final InputSanitizer sanitizer;

    public AuthController(AdminService adminService, InputSanitizer sanitizer) {
        this.adminService = adminService;
        this.sanitizer = sanitizer;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        return adminService.authenticate(request, sanitizer.extractClientIp(httpRequest));
    }
}
