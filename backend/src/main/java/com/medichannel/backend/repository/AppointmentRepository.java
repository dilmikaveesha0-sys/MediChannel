
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    long countBySessionId(Long sessionId);

    @Query("SELECT COALESCE(MAX(a.appointmentNumber), 0) FROM Appointment a WHERE a.sessionId = :sessionId")
    Integer findLastAppointmentNumber(@Param("sessionId") Long sessionId);
}
