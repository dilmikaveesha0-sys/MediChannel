package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    long countBySessionId(Long sessionId);

    long countBySessionIdAndStatusNot(Long sessionId, String status);

    boolean existsByPatientIdAndSessionIdAndStatusNot(Long patientId, Long sessionId, String status);

    @Query("SELECT COALESCE(MAX(a.appointmentNumber), 0) FROM Appointment a WHERE a.sessionId = :sessionId")
    Integer findLastAppointmentNumber(@Param("sessionId") Long sessionId);

    List<Appointment> findByPatientIdOrderByBookedAtDesc(Long patientId);

    List<Appointment> findBySessionIdOrderByAppointmentNumberAsc(Long sessionId);

    List<Appointment> findBySessionIdAndStatusInOrderByAppointmentNumberAsc(Long sessionId, Collection<String> statuses);

    Optional<Appointment> findByBookingReference(String bookingReference);

    @Query("""
        SELECT a FROM Appointment a
        JOIN Session s ON a.sessionId = s.id
        WHERE s.sessionDate = :date
        ORDER BY s.startTime ASC, a.appointmentNumber ASC
    """)
    List<Appointment> findAppointmentsForDate(@Param("date") LocalDate date);

    @Query("""
        SELECT s.sessionDate, COUNT(a)
        FROM Appointment a
        JOIN Session s ON a.sessionId = s.id
        WHERE a.status <> 'CANCELLED'
        GROUP BY s.sessionDate
        ORDER BY s.sessionDate DESC
    """)
    List<Object[]> countAppointmentsPerDay();

    @Query("""
        SELECT s.sessionType, COUNT(a)
        FROM Appointment a
        JOIN Session s ON a.sessionId = s.id
        WHERE a.status <> 'CANCELLED'
        GROUP BY s.sessionType
    """)
    List<Object[]> countAppointmentsBySessionType();

    @Query("SELECT COALESCE(SUM(a.amount), 0) FROM Appointment a WHERE a.paymentStatus = 'PAID'")
    java.math.BigDecimal sumPaidRevenue();

    @Query("""
        SELECT d.id, d.displayName, COUNT(a)
        FROM Appointment a
        JOIN Session s ON a.sessionId = s.id
        JOIN Doctor d ON s.doctorId = d.id
        WHERE a.status <> 'CANCELLED'
        GROUP BY d.id, d.displayName
        ORDER BY COUNT(a) DESC
    """)
    List<Object[]> findTopDoctorsByAppointments();
}
