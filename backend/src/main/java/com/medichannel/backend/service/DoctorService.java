package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorRequest;
import com.medichannel.backend.dto.DoctorResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final UserRepository userRepository;

    public DoctorService(
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            UserRepository userRepository
    ) {
        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.userRepository = userRepository;
    }

    @Cacheable("doctors")
    public List<DoctorResponse> getAllDoctors() {
        Map<Long, String> specNames = specialisationRepository.findAll().stream()
                .collect(Collectors.toMap(Specialisation::getId, Specialisation::getName));

        return doctorRepository.findAll().stream()
                .map(d -> toResponse(d, specNames.getOrDefault(d.getSpecialisationId(), "General")))
                .toList();
    }

    public List<DoctorResponse> searchDoctors(String name, Long specialisationId) {
        return getAllDoctors().stream()
                .filter(d -> name == null || name.isBlank()
                        || d.getDisplayName().toLowerCase().contains(name.trim().toLowerCase()))
                .filter(d -> specialisationId == null || d.getSpecialisationId().equals(specialisationId))
                .toList();
    }

    public DoctorResponse getDoctorById(Long id) {
        Doctor d = doctorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        String specName = specialisationRepository.findById(d.getSpecialisationId())
                .map(Specialisation::getName)
                .orElse("General");
        return toResponse(d, specName);
    }

    @Transactional
    @CacheEvict(value = "doctors", allEntries = true)
    public DoctorResponse createDoctor(DoctorRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (!"DOCTOR".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User does not have DOCTOR role");
        }
        if (doctorRepository.existsByUserId(request.getUserId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor profile already exists for this user");
        }
        if (doctorRepository.existsBySlmcNumber(request.getSlmcNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "SLMC number already registered");
        }
        Specialisation spec = specialisationRepository.findById(request.getSpecialisationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Specialisation not found"));

        Doctor doctor = new Doctor();
        doctor.setUserId(request.getUserId());
        doctor.setSpecialisationId(request.getSpecialisationId());
        doctor.setSlmcNumber(request.getSlmcNumber().trim());
        doctor.setQualifications(request.getQualifications().trim());
        doctor.setDisplayName(request.getDisplayName().trim());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setBio(request.getBio());

        return toResponse(doctorRepository.save(doctor), spec.getName());
    }

    @Transactional
    @CacheEvict(value = "doctors", allEntries = true)
    public DoctorResponse updateDoctor(Long id, DoctorRequest request) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        Specialisation spec = specialisationRepository.findById(request.getSpecialisationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Specialisation not found"));

        if (!doctor.getSlmcNumber().equals(request.getSlmcNumber().trim())
                && doctorRepository.existsBySlmcNumber(request.getSlmcNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "SLMC number already registered");
        }

        doctor.setSpecialisationId(request.getSpecialisationId());
        doctor.setSlmcNumber(request.getSlmcNumber().trim());
        doctor.setQualifications(request.getQualifications().trim());
        doctor.setDisplayName(request.getDisplayName().trim());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setBio(request.getBio());

        return toResponse(doctorRepository.save(doctor), spec.getName());
    }

    private DoctorResponse toResponse(Doctor d, String specName) {
        return new DoctorResponse(
                d.getId(),
                d.getUserId(),
                d.getSpecialisationId(),
                specName,
                d.getSlmcNumber(),
                d.getQualifications(),
                d.getDisplayName(),
                d.getConsultationFee(),
                d.getBio()
        );
    }
}
