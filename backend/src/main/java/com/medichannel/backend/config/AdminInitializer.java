package com.medichannel.backend.config;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.EmailHashService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.time.ZoneId;

@Configuration
@Profile("!test")
public class AdminInitializer {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Bean
    @Order(1)
    public CommandLineRunner createAdmin(
            UserRepository userRepository,
            EmailHashService emailHashService,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            String emailHash = emailHashService.hashEmail(adminEmail);

            if (userRepository.existsByEmailHash(emailHash)) {
                return;
            }

            User admin = new User();
            admin.setEmailHash(emailHash);
            admin.setEmail(adminEmail.trim().toLowerCase());
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setStatus("ACTIVE");
            admin.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));
            admin.setFailedLoginAttempts(0);
            admin.setMustChangePassword(false);
            admin.setLockedUntil(null);

            userRepository.save(admin);
        };
    }
}
