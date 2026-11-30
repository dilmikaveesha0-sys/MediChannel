
package com.medichannel.backend.service;

import com.medichannel.backend.entity.TokenBlacklist;
import com.medichannel.backend.repository.TokenBlacklistRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.Date;
import java.util.HexFormat;

@Service
public class TokenBlacklistService {

    private final TokenBlacklistRepository repository;
    private final JwtService jwtService;

    public TokenBlacklistService(
            TokenBlacklistRepository repository,
            JwtService jwtService
    ) {
        this.repository = repository;
        this.jwtService = jwtService;
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hash);

        } catch (Exception e) {
            throw new IllegalStateException(
                    "Unable to hash JWT token", e
            );
        }
    }

    @Transactional
    public void blacklistToken(String token) {

        String tokenHash = hashToken(token);

        if (repository.existsByTokenHash(tokenHash)) {
            return;
        }

        Date expiration = jwtService.extractExpiration(token);

        TokenBlacklist blacklistedToken = new TokenBlacklist();

        blacklistedToken.setTokenHash(tokenHash);
        blacklistedToken.setExpiresAt(
                expiration.toInstant().atOffset(
                        java.time.ZoneOffset.UTC
                )
        );
        blacklistedToken.setCreatedAt(OffsetDateTime.now());

        repository.save(blacklistedToken);
    }

    public boolean isTokenBlacklisted(String token) {
        return repository.existsByTokenHash(hashToken(token));
    }
}
