
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {

    boolean existsByUserId(Long userId);

    boolean existsByNicHash(String nicHash);

    Optional<Patient> findByUserId(Long userId);

    @Query("""
        SELECT DISTINCT p
        FROM Patient p
        WHERE EXISTS (
            SELECT a
            FROM Appointment a, Session s
            WHERE a.patientId = p.id
            AND a.sessionId = s.id
            AND s.doctorId = :doctorId
            AND a.status = 'COMPLETED'
        )
        """)
    List<Patient> findPatientsTreatedByDoctorId(
            @Param("doctorId") Long doctorId
    );
}
