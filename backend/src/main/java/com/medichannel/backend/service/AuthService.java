
package com.medichannel.backend.service;

import com.medichannel.backend.dto.AuthResponse;
import com.medichannel.backend.dto.LoginRequest;
import com.medichannel.backend.dto.RegisterRequest;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.entity.Patient;

import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.repository.PatientRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailHashService emailHashService;
    private final NicHashService nicHashService;
    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;

    public AuthService(
            UserRepository userRepository,
            PatientRepository patientRepository,
            PasswordEncoder passwordEncoder,
            EmailHashService emailHashService,
            NicHashService nicHashService,
            JwtService jwtService,
            TokenBlacklistService tokenBlacklistService
    ) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailHashService = emailHashService;
        this.nicHashService = nicHashService;
        this.jwtService = jwtService;
        this.tokenBlacklistService = tokenBlacklistService;
    }

    // CUSTOMER REGISTRATION
    @Transactional
    public AuthResponse register(RegisterRequest request) {

        String emailHash =
                emailHashService.hashEmail(request.getEmail());

        String nicHash =
                nicHashService.hashNic(request.getNic());

        if (userRepository.existsByEmailHash(emailHash)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        if (patientRepository.existsByNicHash(nicHash)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "NIC already registered"
            );
        }

        User user = new User();
        user.setEmailHash(emailHash);
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword())
        );
        user.setRole("CUSTOMER");
        user.setStatus("ACTIVE");
        user.setCreatedAt(OffsetDateTime.now());
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);

        User savedUser = userRepository.saveAndFlush(user);

        Patient patient = new Patient();
        patient.setUserId(savedUser.getId());
        patient.setFullName(request.getFullName());
        patient.setNicHash(nicHash);
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setPhone(request.getPhone());
        patient.setAddress(request.getAddress());

        patientRepository.save(patient);

        String token = jwtService.generateToken(
                savedUser.getId(),
                savedUser.getRole()
        );

        return new AuthResponse(
                token,
                savedUser.getId(),
                savedUser.getRole()
        );
    }

    // USER LOGIN WITH FAILED LOGIN PROTECTION
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResponse login(LoginRequest request) {

        String emailHash =
                emailHashService.hashEmail(request.getEmail());

        User user = userRepository.findByEmailHash(emailHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        OffsetDateTime now = OffsetDateTime.now();

        if (user.getLockedUntil() != null) {

            if (user.getLockedUntil().isAfter(now)) {
                throw new ResponseStatusException(
                        HttpStatus.LOCKED,
                        "Account is temporarily locked. Try again later."
                );
            }

            user.setLockedUntil(null);
            user.setFailedLoginAttempts(0);
            userRepository.saveAndFlush(user);
        }

        if (!"ACTIVE".equals(user.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Account is not active"
            );
        }

        boolean passwordCorrect = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash()
        );

        if (!passwordCorrect) {

            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);

            if (attempts >= MAX_FAILED_ATTEMPTS) {

                user.setLockedUntil(
                        now.plusMinutes(LOCK_DURATION_MINUTES)
                );

                userRepository.saveAndFlush(user);

                throw new ResponseStatusException(
                        HttpStatus.LOCKED,
                        "Too many failed attempts. Account locked for 15 minutes."
                );
            }

            userRepository.saveAndFlush(user);

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.saveAndFlush(user);

        String token = jwtService.generateToken(
                user.getId(),
                user.getRole()
        );

        return new AuthResponse(
                token,
                user.getId(),
                user.getRole()
        );
    }

    // USER LOGOUT
    @Transactional
    public void logout(String token) {

        OffsetDateTime expiresAt = OffsetDateTime.ofInstant(
                jwtService.extractExpiration(token),
                ZoneOffset.UTC
        );

        tokenBlacklistService.blacklistToken(
                token,
                expiresAt
        );
    }
}
