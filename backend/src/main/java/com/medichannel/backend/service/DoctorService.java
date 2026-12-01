
package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorRegisterRequest;
import com.medichannel.backend.dto.DoctorResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final SpecialisationRepository specialisationRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailHashService emailHashService;

    public DoctorService(
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            SpecialisationRepository specialisationRepository,
            PasswordEncoder passwordEncoder,
            EmailHashService emailHashService
    ) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.specialisationRepository = specialisationRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailHashService = emailHashService;
    }

    public List<DoctorResponse> getAllDoctors() {
        return doctorRepository.findAll()
                .stream()
                .map(doctor -> new DoctorResponse(
                        doctor.getId(),
                        doctor.getUserId(),
                        doctor.getSpecialisationId(),
                        doctor.getSlmcNumber(),
                        doctor.getQualifications(),
                        doctor.getDisplayName()
                ))
                .toList();
    }

    @Transactional
    public DoctorResponse createDoctor(DoctorRegisterRequest request) {

        String emailHash =
                emailHashService.hashEmail(request.getEmail());

        if (userRepository.existsByEmailHash(emailHash)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        if (doctorRepository.existsBySlmcNumber(request.getSlmcNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "SLMC number already registered"
            );
        }

        if (!specialisationRepository.existsById(
                request.getSpecialisationId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Specialisation not found"
            );
        }

        User user = new User();
        user.setEmailHash(emailHash);
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword())
        );
        user.setRole("DOCTOR");
        user.setStatus("ACTIVE");
        user.setCreatedAt(
                OffsetDateTime.now(ZoneId.of("Asia/Colombo"))
        );
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);

        User savedUser = userRepository.saveAndFlush(user);

        Doctor doctor = new Doctor();
        doctor.setUserId(savedUser.getId());
        doctor.setSpecialisationId(request.getSpecialisationId());
        doctor.setSlmcNumber(request.getSlmcNumber());
        doctor.setQualifications(request.getQualifications());
        doctor.setDisplayName(request.getDisplayName());

        Doctor savedDoctor = doctorRepository.save(doctor);

        return new DoctorResponse(
                savedDoctor.getId(),
                savedDoctor.getUserId(),
                savedDoctor.getSpecialisationId(),
                savedDoctor.getSlmcNumber(),
                savedDoctor.getQualifications(),
                savedDoctor.getDisplayName()
        );
    }
}
