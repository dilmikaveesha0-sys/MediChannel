package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Session;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<Session, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Session s WHERE s.id = :id")
    Optional<Session> findByIdForUpdate(@Param("id") Long id);

    List<Session> findByDoctorIdOrderBySessionDateAscStartTimeAsc(Long doctorId);

    List<Session> findBySessionDateOrderByStartTimeAsc(LocalDate sessionDate);

    @Query("""
        SELECT COUNT(s) > 0 FROM Session s
        WHERE s.doctorId = :doctorId
          AND s.sessionDate = :sessionDate
          AND s.status <> 'CANCELLED'
          AND (:excludeId IS NULL OR s.id <> :excludeId)
          AND s.startTime < :endTime
          AND s.endTime > :startTime
    """)
    boolean existsDoctorOverlap(
            @Param("doctorId") Long doctorId,
            @Param("sessionDate") LocalDate sessionDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );

    @Query("""
        SELECT COUNT(s) > 0 FROM Session s
        WHERE s.roomId = :roomId
          AND s.sessionDate = :sessionDate
          AND s.status <> 'CANCELLED'
          AND (:excludeId IS NULL OR s.id <> :excludeId)
          AND s.startTime < :endTime
          AND s.endTime > :startTime
    """)
    boolean existsRoomOverlap(
            @Param("roomId") Long roomId,
            @Param("sessionDate") LocalDate sessionDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeId") Long excludeId
    );
}
