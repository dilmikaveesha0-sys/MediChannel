package com.medichannel.backend.service;

import com.medichannel.backend.dto.PatientProfileUpdateRequest;
import com.medichannel.backend.dto.PatientResponse;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final NicHashService nicHashService;

    public PatientService(PatientRepository patientRepository, NicHashService nicHashService) {
        this.patientRepository = patientRepository;
        this.nicHashService = nicHashService;
    }

    public List<PatientResponse> getAllPatients() {
        return patientRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }
    
    public Page<PatientResponse> getPatientsPage(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("id").descending());
        return patientRepository.findAll(pageable).map(this::toResponse);
    }

    public PatientResponse getMyProfile(Long userId) {
        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        return toResponse(patient);
    }

    @Transactional
    public PatientResponse updateMyProfile(Long userId, PatientProfileUpdateRequest request) {
        Patient patient = patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found"));
        patient.setFullName(request.getFullName().trim());
        patient.setDateOfBirth(request.getDateOfBirth().toString());
        patient.setGender(request.getGender());
        patient.setPhone(request.getPhone().trim());
        patient.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        return toResponse(patientRepository.save(patient));
    }

    public PatientResponse findByNic(String nic) {
        String nicHash = nicHashService.hashNic(nic);
        Patient patient = patientRepository.findByNicHash(nicHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found for NIC"));
        return toResponse(patient);
    }

    private PatientResponse toResponse(Patient p) {
        return new PatientResponse(
                p.getId(),
                p.getUserId(),
                p.getFullName(),
                p.getNic(),
                p.getDateOfBirth(),
                p.getGender(),
                p.getPhone(),
                p.getAddress()
        );
    }
}
