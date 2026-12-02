package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    boolean existsByAppointmentId(Long appointmentId);
    Optional<Feedback> findByAppointmentId(Long appointmentId);
    List<Feedback> findByStatusOrderByCreatedAtDesc(String status);
    List<Feedback> findAllByOrderByCreatedAtDesc();

    @Query("""
        SELECT d.id, d.displayName, AVG(f.rating), COUNT(f)
        FROM Feedback f
        JOIN Appointment a ON f.appointmentId = a.id
        JOIN Session s ON a.sessionId = s.id
        JOIN Doctor d ON s.doctorId = d.id
        WHERE f.status <> 'HIDDEN'
        GROUP BY d.id, d.displayName
        ORDER BY AVG(f.rating) DESC
    """)
    List<Object[]> findAverageRatingPerDoctor();
}
