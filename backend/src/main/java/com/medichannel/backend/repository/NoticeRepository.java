package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Notice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface NoticeRepository extends JpaRepository<Notice, Long> {

    @Query("""
        SELECT n FROM Notice n
        WHERE n.isPublished = true
          AND (n.expiresAt IS NULL OR n.expiresAt > :now)
        ORDER BY n.createdAt DESC
    """)
    List<Notice> findActiveNotices(@Param("now") OffsetDateTime now);

    List<Notice> findAllByOrderByCreatedAtDesc();
}
