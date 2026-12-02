
package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Feedback;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeedbackRepository
        extends JpaRepository<Feedback, Long> {

    @Query("""
        SELECT f
        FROM Feedback f, Appointment a, Patient p
        WHERE f.appointmentId = a.id
        AND a.patientId = p.id
        AND p.userId = :userId
        ORDER BY f.createdAt DESC
        """)
    List<Feedback> findByCustomerUserId(
            @Param("userId") Long userId
    );
}
