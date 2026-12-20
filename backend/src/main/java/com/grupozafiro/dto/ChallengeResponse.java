package com.grupozafiro.dto;

public record ChallengeResponse(
        String challengeToken,
        String powSalt,
        int powDifficulty,
        long minSubmitMs
) {}
