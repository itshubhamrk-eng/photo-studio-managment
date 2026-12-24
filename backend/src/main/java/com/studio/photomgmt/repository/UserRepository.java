package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    long countByEnabledTrue();

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    Optional<User> findByPasswordResetToken(String token);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.name = :roleName")
    List<User> findByRoleName(com.studio.photomgmt.entity.Role.RoleName roleName);

    List<User> findByStudio_IdAndEnabledTrueOrderByFullName(Long studioId);

    Optional<User> findFirstByStudio_IdAndIsStudioAdminTrue(Long studioId);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE u.studio.id = :studioId " +
           "AND r.name IN ('ROLE_STUDIO_ADMIN','ROLE_ADMIN') ORDER BY u.id ASC")
    List<User> findStudioAdminUsers(Long studioId);
}
