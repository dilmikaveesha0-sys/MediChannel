
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Consultation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ConsultationRepository
        extends JpaRepository<Consultation, Long> {

    Optional<Consultation> findByAppointmentId(Long appointmentId);

    // CUSTOMER: Only their own consultation
    @Query("""
        SELECT c
        FROM Consultation c, Appointment a, Patient p
        WHERE c.appointmentId = a.id
        AND a.patientId = p.id
        AND p.userId = :userId
        AND c.appointmentId = :appointmentId
        """)
    Optional<Consultation> findForCustomer(
            @Param("appointmentId") Long appointmentId,
            @Param("userId") Long userId
    );

    // DOCTOR: Only consultations belonging to their sessions
    @Query("""
        SELECT c
        FROM Consultation c, Appointment a, Session s, Doctor d
        WHERE c.appointmentId = a.id
        AND a.sessionId = s.id
        AND s.doctorId = d.id
        AND d.userId = :userId
        AND c.appointmentId = :appointmentId
        """)
    Optional<Consultation> findForDoctor(
            @Param("appointmentId") Long appointmentId,
            @Param("userId") Long userId
    );
}
