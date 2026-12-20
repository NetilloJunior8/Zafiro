package com.grupozafiro.repository;

import com.grupozafiro.entity.AdminUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminUserRepository extends JpaRepository<AdminUser, Long> {
    Optional<AdminUser> findByUsername(String username);
    Optional<AdminUser> findByEmailIgnoreCase(String email);
    Optional<AdminUser> findByEmailIgnoreCaseOrUsernameIgnoreCase(String email, String username);
}
