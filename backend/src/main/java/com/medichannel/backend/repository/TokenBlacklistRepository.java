
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.TokenBlacklist;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TokenBlacklistRepository
        extends JpaRepository<TokenBlacklist, Long> {

    boolean existsByTokenHash(String tokenHash);
}
