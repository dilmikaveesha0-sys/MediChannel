package com.medichannel.backend.service;

import com.medichannel.backend.dto.AuthResponse;
import com.medichannel.backend.dto.LoginRequest;
import com.medichannel.backend.dto.RegisterRequest;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;
    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailHashService emailHashService;
    private final NicHashService nicHashService;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;

    public AuthService(
            UserRepository userRepository,
            PatientRepository patientRepository,
            PasswordEncoder passwordEncoder,
            EmailHashService emailHashService,
            NicHashService nicHashService,
            JwtService jwtService,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailHashService = emailHashService;
        this.nicHashService = nicHashService;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String normalizedNic = request.getNic().trim().toUpperCase(Locale.ROOT);
        String emailHash = emailHashService.hashEmail(normalizedEmail);
        String nicHash = nicHashService.hashNic(normalizedNic);

        if (userRepository.existsByEmailHash(emailHash)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (patientRepository.existsByNicHash(nicHash)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "NIC already registered");
        }

        User user = new User();
        user.setEmailHash(emailHash);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole("CUSTOMER");
        user.setStatus("ACTIVE");
        user.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));
        user.setFailedLoginAttempts(0);
        user.setMustChangePassword(false);

        User savedUser = userRepository.saveAndFlush(user);

        Patient patient = new Patient();
        patient.setUserId(savedUser.getId());
        patient.setFullName(request.getFullName().trim());
        patient.setNic(normalizedNic);
        patient.setNicHash(nicHash);
        patient.setDateOfBirth(request.getDateOfBirth().toString());
        patient.setGender(request.getGender());
        patient.setPhone(request.getPhone().trim());
        patient.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);

        patientRepository.save(patient);
        auditLogService.log(savedUser.getId(), "CUSTOMER_REGISTERED", "New patient account created");

        String token = jwtService.generateToken(savedUser.getId(), savedUser.getRole());
        return new AuthResponse(token, savedUser.getId(), savedUser.getRole(), false);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResponse login(LoginRequest request) {
        String emailHash = emailHashService.hashEmail(request.getEmail());

        User user = userRepository.findByEmailHash(emailHash)
                .orElseThrow(() -> {
                    auditLogService.log(null, "LOGIN_FAILED", "Invalid credentials");
                    return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
                });

        OffsetDateTime now = OffsetDateTime.now(COLOMBO_ZONE);

        if (user.getLockedUntil() != null) {
            if (user.getLockedUntil().isAfter(now)) {
                auditLogService.log(user.getId(), "LOGIN_BLOCKED_LOCKED", "Attempted login while locked");
                throw new ResponseStatusException(HttpStatus.LOCKED, "Account is temporarily locked. Try again later.");
            }
            user.setLockedUntil(null);
            user.setFailedLoginAttempts(0);
            userRepository.saveAndFlush(user);
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);

            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(now.plusMinutes(LOCK_DURATION_MINUTES));
                userRepository.saveAndFlush(user);
                auditLogService.log(user.getId(), "ACCOUNT_LOCKED", "Locked for 15 minutes after 5 failed attempts");
                throw new ResponseStatusException(HttpStatus.LOCKED, "Too many failed attempts. Account locked for 15 minutes.");
            }

            userRepository.saveAndFlush(user);
            auditLogService.log(user.getId(), "LOGIN_FAILED", "Invalid password attempt " + attempts);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        if (!"ACTIVE".equals(user.getStatus())) {
            auditLogService.log(user.getId(), "LOGIN_BLOCKED_INACTIVE", "Account inactive");
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not active");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.saveAndFlush(user);

        auditLogService.log(user.getId(), "LOGIN_SUCCESS", "Role: " + user.getRole());

        String token = jwtService.generateToken(user.getId(), user.getRole());
        return new AuthResponse(token, user.getId(), user.getRole(), user.isMustChangePassword());
    }

    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (!user.isMustChangePassword()) {
            if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
            }
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        userRepository.save(user);
        auditLogService.log(userId, "PASSWORD_CHANGED", "User updated password");
    }

    public String issueWsTicket(Long userId) {
        User user = getUserById(userId);
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is not active");
        }
        return jwtService.generateWsTicket(user.getId(), user.getRole());
    }

    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
