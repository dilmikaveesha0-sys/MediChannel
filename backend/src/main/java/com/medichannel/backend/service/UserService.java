package com.medichannel.backend.service;

import com.medichannel.backend.dto.CreateStaffRequest;
import com.medichannel.backend.dto.UserResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.security.SecurityUtils;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;

@Service
public class UserService {

    private static final ZoneId COLOMBO_ZONE = ZoneId.of("Asia/Colombo");

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final EmailHashService emailHashService;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            EmailHashService emailHashService,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.emailHashService = emailHashService;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    public Page<UserResponse> getUsers(String role, String status, Pageable pageable) {
        Page<User> page;
        boolean hasRole = role != null && !role.isBlank();
        boolean hasStatus = status != null && !status.isBlank();

        if (hasRole && hasStatus) {
            page = userRepository.findByRoleAndStatus(role.toUpperCase(Locale.ROOT), status.toUpperCase(Locale.ROOT), pageable);
        } else if (hasRole) {
            page = userRepository.findByRole(role.toUpperCase(Locale.ROOT), pageable);
        } else if (hasStatus) {
            page = userRepository.findByStatus(status.toUpperCase(Locale.ROOT), pageable);
        } else {
            page = userRepository.findAll(pageable);
        }

        return page.map(u -> new UserResponse(
                u.getId(),
                u.getEmail(),
                u.getRole(),
                u.getStatus(),
                u.isMustChangePassword(),
                u.getCreatedAt()
        ));
    }

    @Transactional
    @CacheEvict(value = "doctors", allEntries = true)
    public UserResponse createStaffAccount(CreateStaffRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String emailHash = emailHashService.hashEmail(normalizedEmail);

        if (userRepository.existsByEmailHash(emailHash)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }

        if ("DOCTOR".equals(request.getRole())) {
            if (request.getSpecialisationId() == null
                    || request.getSlmcNumber() == null || request.getSlmcNumber().isBlank()
                    || request.getQualifications() == null || request.getQualifications().isBlank()
                    || request.getDisplayName() == null || request.getDisplayName().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Doctor profile fields (specialisationId, slmcNumber, qualifications, displayName) are required"
                );
            }
            if (!specialisationRepository.existsById(request.getSpecialisationId())) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Specialisation not found");
            }
            if (doctorRepository.existsBySlmcNumber(request.getSlmcNumber().trim())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "SLMC number already registered");
            }
        }

        User user = new User();
        user.setEmailHash(emailHash);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setStatus("ACTIVE");
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts(0);
        user.setCreatedAt(OffsetDateTime.now(COLOMBO_ZONE));

        User savedUser = userRepository.saveAndFlush(user);

        if ("DOCTOR".equals(request.getRole())) {
            Doctor doctor = new Doctor();
            doctor.setUserId(savedUser.getId());
            doctor.setSpecialisationId(request.getSpecialisationId());
            doctor.setSlmcNumber(request.getSlmcNumber().trim());
            doctor.setQualifications(request.getQualifications().trim());
            doctor.setDisplayName(request.getDisplayName().trim());
            doctor.setConsultationFee(request.getConsultationFee() != null ? request.getConsultationFee() : BigDecimal.ZERO);
            doctor.setBio(request.getBio());
            doctorRepository.save(doctor);
        }

        auditLogService.log(SecurityUtils.getCurrentUserId(), "STAFF_CREATED",
                "Created " + savedUser.getRole() + " user ID " + savedUser.getId());

        return new UserResponse(
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getRole(),
                savedUser.getStatus(),
                savedUser.isMustChangePassword(),
                savedUser.getCreatedAt()
        );
    }

    @Transactional
    public void updateUserStatus(Long targetUserId, String status) {
        if (!"ACTIVE".equals(status) && !"INACTIVE".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid account status");
        }

        Long currentAdminId = SecurityUtils.getCurrentUserId();
        if (currentAdminId != null && currentAdminId.equals(targetUserId) && "INACTIVE".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin cannot deactivate their own account");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        user.setStatus(status);
        userRepository.save(user);
        auditLogService.log(currentAdminId, "USER_STATUS_CHANGED",
                "User " + targetUserId + " status set to " + status);
    }

    @Transactional
    public void resetStaffPassword(Long userId, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!"DOCTOR".equals(user.getRole()) && !"MANAGER".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password reset is only allowed for DOCTOR or MANAGER accounts");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);

        userRepository.save(user);
        auditLogService.log(SecurityUtils.getCurrentUserId(), "STAFF_PASSWORD_RESET",
                "Reset temporary password for user " + userId);
    }
}
