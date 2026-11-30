package com.medichannel.backend;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.service.EmailHashService;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class StaffAccountCreator {

    @Bean
    CommandLineRunner createStaff(
            UserRepository userRepository,
            EmailHashService emailHashService,
            PasswordEncoder passwordEncoder) {

        return args -> {

            String email = "staff.test@medichannel.local";
            String password = "StaffTest@123";

            String emailHash = emailHashService.hashEmail(email);

            if (!userRepository.existsByEmailHash(emailHash)) {

                User staff = new User();

                staff.setEmailHash(emailHash);
                staff.setPasswordHash(passwordEncoder.encode(password));
                staff.setRole("STAFF");
                staff.setStatus("ACTIVE");
                staff.setFailedLoginAttempts(0);

                userRepository.save(staff);

                System.out.println("Temporary STAFF account created.");

            } else {
                System.out.println("Temporary STAFF account already exists.");
            }
        };
    }
}