package com.medichannel.backend.config;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.JwtService;
import com.medichannel.backend.service.TokenBlacklistService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            TokenBlacklistService tokenBlacklistService,
            UserRepository userRepository
    ) {
        this.jwtService = jwtService;
        this.tokenBlacklistService = tokenBlacklistService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);

            try {
                if (tokenBlacklistService.isTokenBlacklisted(token)) {
                    SecurityContextHolder.clearContext();
                } else {
                    Claims claims = jwtService.parseClaims(token);
                    String scope = claims.get("scope", String.class);

                    // Reject single-purpose WebSocket tickets on REST endpoints
                    if ("WS".equals(scope)) {
                        SecurityContextHolder.clearContext();
                    } else {
                        Long userId = Long.valueOf(claims.getSubject());
                        User user = userRepository.findById(userId).orElse(null);

                        boolean active = user != null
                                && "ACTIVE".equals(user.getStatus())
                                && (user.getLockedUntil() == null || !user.getLockedUntil().isAfter(OffsetDateTime.now(COLOMBO_ZONE)));

                        if (!active) {
                            SecurityContextHolder.clearContext();
                        } else {
                            var authentication = new UsernamePasswordAuthenticationToken(
                                    user.getId().toString(),
                                    null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole()))
                            );
                            SecurityContextHolder.getContext().setAuthentication(authentication);
                        }
                    }
                }
            } catch (JwtException | IllegalArgumentException e) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}
