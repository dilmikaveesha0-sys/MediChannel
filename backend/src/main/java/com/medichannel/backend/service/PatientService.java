
package com.medichannel.backend.service;

import com.medichannel.backend.dto.PatientRequest;
import com.medichannel.backend.dto.PatientResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;

    public PatientService(
            PatientRepository patientRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository) {

        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
    }

    // Get patients according to the logged-in user's role
    public List<PatientResponse> getAllPatients() {

        Long userId = getCurrentUserId();

        if (hasRole("CUSTOMER")) {

            Patient patient = patientRepository.findByUserId(userId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Patient not found"
                    ));

            return List.of(convertToResponse(patient));
        }

        if (hasRole("DOCTOR")) {

            Doctor doctor = findDoctorByUserId(userId);

            return patientRepository
                    .findPatientsTreatedByDoctorId(doctor.getId())
                    .stream()
                    .map(this::convertToResponse)
                    .toList();
        }

        throw forbidden();
    }

    // Get one patient with ownership / treatment verification
    public PatientResponse getPatientById(Long id) {

        Patient patient = findPatient(id);

        if (hasRole("CUSTOMER")) {

            if (!patient.getUserId().equals(getCurrentUserId())) {
                throw forbidden();
            }

            return convertToResponse(patient);
        }

        if (hasRole("DOCTOR")) {

            Doctor doctor = findDoctorByUserId(getCurrentUserId());

            boolean treatedPatient = patientRepository
                    .findPatientsTreatedByDoctorId(doctor.getId())
                    .stream()
                    .anyMatch(p -> p.getId().equals(patient.getId()));

            if (!treatedPatient) {
                throw forbidden();
            }

            return convertToResponse(patient);
        }

        throw forbidden();
    }

    // CUSTOMER can create only their own patient profile
    @Transactional
    public PatientResponse createPatient(PatientRequest request) {

        requireRole("CUSTOMER");

        Long userId = getCurrentUserId();

        if (!userId.equals(request.getUserId())) {
            throw forbidden();
        }

        if (!userRepository.existsById(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User does not exist"
            );
        }

        if (patientRepository.existsByUserId(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A patient already exists for this user"
            );
        }

        if (patientRepository.existsByNicHash(request.getNicHash())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This NIC is already registered"
            );
        }

        Patient patient = new Patient();

        updatePatientFields(patient, request);
        patient.setUserId(userId);

        Patient savedPatient = patientRepository.save(patient);

        return convertToResponse(savedPatient);
    }

    // CUSTOMER can update only their own profile
    @Transactional
    public PatientResponse updatePatient(
            Long id,
            PatientRequest request) {

        requireRole("CUSTOMER");

        Long userId = getCurrentUserId();

        Patient patient = findPatient(id);

        if (!patient.getUserId().equals(userId)
                || !userId.equals(request.getUserId())) {
            throw forbidden();
        }

        if (patientRepository.existsByNicHash(request.getNicHash())
                && !request.getNicHash().equals(patient.getNicHash())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This NIC is already registered"
            );
        }

        updatePatientFields(patient, request);
        patient.setUserId(userId);

        Patient updatedPatient = patientRepository.save(patient);

        return convertToResponse(updatedPatient);
    }

    // Patient deletion is disabled to protect medical history
    @Transactional
    public void deletePatient(Long id) {

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Patient records cannot be deleted"
        );
    }

    private Patient findPatient(Long id) {

        return patientRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient not found"
                ));
    }

    private Doctor findDoctorByUserId(Long userId) {

        return doctorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"
                ));
    }

    private void updatePatientFields(
            Patient patient,
            PatientRequest request) {

        patient.setFullName(request.getFullName());
        patient.setNicHash(request.getNicHash());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setPhone(request.getPhone());
        patient.setAddress(request.getAddress());
    }

    private PatientResponse convertToResponse(Patient patient) {

        return new PatientResponse(
                patient.getId(),
                patient.getUserId(),
                patient.getFullName(),
                patient.getDateOfBirth(),
                patient.getPhone(),
                patient.getAddress()
        );
    }

    private Long getCurrentUserId() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        try {
            return Long.parseLong(authentication.getName());

        } catch (NumberFormatException e) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authenticated user"
            );
        }
    }

    private boolean hasRole(String role) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority ->
                        authority.equals("ROLE_" + role));
    }

    private void requireRole(String role) {

        if (!hasRole(role)) {
            throw forbidden();
        }
    }

    private ResponseStatusException forbidden() {

        return new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not authorized to access this patient record"
        );
    }
}
