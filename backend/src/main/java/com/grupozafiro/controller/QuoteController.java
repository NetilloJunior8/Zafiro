package com.grupozafiro.controller;

import com.grupozafiro.dto.CreateQuoteRequest;
import com.grupozafiro.dto.QuoteResponse;
import com.grupozafiro.security.InputSanitizer;
import com.grupozafiro.service.QuoteService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/quotes")
public class QuoteController {

    private final QuoteService quoteService;
    private final InputSanitizer sanitizer;

    public QuoteController(QuoteService quoteService, InputSanitizer sanitizer) {
        this.quoteService = quoteService;
        this.sanitizer = sanitizer;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public QuoteResponse createQuote(@Valid @RequestBody CreateQuoteRequest request, HttpServletRequest httpRequest) {
        return quoteService.createQuote(request, sanitizer.extractClientIp(httpRequest));
    }
}
