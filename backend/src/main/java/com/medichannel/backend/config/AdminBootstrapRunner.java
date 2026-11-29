
package com.medichannel.backend.config;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.EmailHashService;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.util.Scanner;

@Configuration
public class AdminBootstrapRunner {

    @Bean
    CommandLineRunner createAdmin(
            UserRepository userRepository,
            EmailHashService emailHashService,
            PasswordEncoder passwordEncoder) {

        return args -> {
            if (userRepository.findAll().stream()
                    .anyMatch(user -> "ADMIN".equals(user.getRole()))) {
                System.out.println("Admin account already exists.");
                return;
            }

            Scanner scanner = new Scanner(System.in);

            System.out.print("Enter Admin email: ");
            String email = scanner.nextLine().trim();

            System.out.print("Enter Admin password: ");
            String password = scanner.nextLine();

            if (email.isBlank() || password.length() < 8) {
                throw new IllegalArgumentException(
                        "Email is required and password must have at least 8 characters.");
            }

            String emailHash = emailHashService.hashEmail(email);

            if (userRepository.existsByEmailHash(emailHash)) {
                throw new IllegalStateException(
                        "This email already belongs to another account.");
            }

            User admin = new User();
            admin.setEmailHash(emailHash);
            admin.setPasswordHash(passwordEncoder.encode(password));
            admin.setRole("ADMIN");
            admin.setStatus("ACTIVE");
            admin.setCreatedAt(OffsetDateTime.now());
            admin.setFailedLoginAttempts(0);
            admin.setLockedUntil(null);

            userRepository.save(admin);

            System.out.println("Admin account created successfully!");
        };
    }
}
