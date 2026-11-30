
package com.medichannel.backend.config;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.EmailHashService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;

@Configuration
public class AdminInitializer {

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Bean
    public CommandLineRunner createAdmin(
            UserRepository userRepository,
            EmailHashService emailHashService,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {

            String emailHash = emailHashService.hashEmail(adminEmail);

            if (userRepository.existsByEmailHash(emailHash)) {
                System.out.println("Admin account already exists.");
                return;
            }

            User admin = new User();

            admin.setEmailHash(emailHash);
            admin.setPasswordHash(
                    passwordEncoder.encode(adminPassword)
            );
            admin.setRole("ADMIN");
            admin.setStatus("ACTIVE");
            admin.setCreatedAt(OffsetDateTime.now());
            admin.setFailedLoginAttempts(0);
            admin.setLockedUntil(null);

            userRepository.save(admin);

            System.out.println("Admin account created successfully.");
        };
    }
}
