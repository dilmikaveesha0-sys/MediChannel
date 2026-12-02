package com.medichannel.backend.repository;

import com.medichannel.backend.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailHash(String emailHash);
    boolean existsByEmailHash(String emailHash);
    Page<User> findByRole(String role, Pageable pageable);
    Page<User> findByStatus(String status, Pageable pageable);
    Page<User> findByRoleAndStatus(String role, String status, Pageable pageable);
    long countByRole(String role);
    long countByStatus(String status);
}
