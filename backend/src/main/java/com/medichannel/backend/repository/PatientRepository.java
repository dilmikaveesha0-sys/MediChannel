package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    boolean existsByUserId(Long userId);
    boolean existsByNicHash(String nicHash);
    Optional<Patient> findByUserId(Long userId);
    Optional<Patient> findByNicHash(String nicHash);
}
