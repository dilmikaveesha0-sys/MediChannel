
package com.medichannel.backend.service;

import com.medichannel.backend.entity.TokenBlacklist;
import com.medichannel.backend.repository.TokenBlacklistRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.HexFormat;

@Service
public class TokenBlacklistService {

    private final TokenBlacklistRepository repository;

    public TokenBlacklistService(TokenBlacklistRepository repository) {
        this.repository = repository;
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(
                token.getBytes(StandardCharsets.UTF_8)
            );
            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                "SHA-256 algorithm is not available", e
            );
        }
    }

    @Transactional
    public void blacklistToken(String token, OffsetDateTime expiresAt) {

        String tokenHash = hashToken(token);

        if (!repository.existsByTokenHash(tokenHash)) {
            TokenBlacklist blacklist = new TokenBlacklist();

            blacklist.setTokenHash(tokenHash);
            blacklist.setExpiresAt(expiresAt);
            blacklist.setCreatedAt(OffsetDateTime.now());

            repository.save(blacklist);
        }
    }

    public boolean isTokenBlacklisted(String token) {

        String tokenHash = hashToken(token);

        return repository.existsByTokenHash(tokenHash);
    }
}
