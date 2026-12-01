
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Appointment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    long countBySessionIdAndStatusIn(Long sessionId, List<String> statuses);

    boolean existsByPatientIdAndSessionIdAndStatusIn(
            Long patientId,
            Long sessionId,
            List<String> statuses
    );

    List<Appointment> findByPatientId(Long patientId);

    Optional<Appointment> findByIdAndPatientId(Long id, Long patientId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Appointment a WHERE a.id = :id")
    Optional<Appointment> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT COALESCE(MAX(a.appointmentNumber), 0) FROM Appointment a WHERE a.sessionId = :sessionId")
    Integer findLastAppointmentNumber(@Param("sessionId") Long sessionId);
}
