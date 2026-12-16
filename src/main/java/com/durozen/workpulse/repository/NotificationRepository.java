
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;

import java.util.Optional;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    Page<Notification>
    findAllByCompanyIdAndUserIdOrderByCreatedAtDesc(
            Long companyId,
            Long userId,
            Pageable pageable);

    long countByCompanyIdAndUserIdAndIsReadFalse(
            Long companyId,
            Long userId);

    Optional<Notification> findByIdAndCompanyIdAndUserId(
            Long id,
            Long companyId,
            Long userId);


    @Modifying
    @Query("""
    UPDATE Notification n
    SET n.isRead = true,
        n.readAt = :readAt
    WHERE n.companyId = :companyId
      AND n.userId = :userId
      AND n.isRead = false
""")
    int markAllAsRead(
            @Param("companyId") Long companyId,
            @Param("userId") Long userId,
            @Param("readAt") LocalDateTime readAt
    );

}
