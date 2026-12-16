
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.NotificationRequest;
import com.durozen.workpulse.entity.Notification;
import com.durozen.workpulse.repository.NotificationRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(
            NotificationRepository repository) {
        this.repository = repository;
    }

    // 1. CREATE NOTIFICATION
    @Transactional
    public Notification createNotification(
            Long companyId,
            NotificationRequest request) {

        Notification notification = new Notification();

        notification.setCompanyId(companyId);
        notification.setUserId(request.userId());
        notification.setTitle(request.title());
        notification.setMessage(request.message());
        notification.setNotificationType(
                request.notificationType());
        notification.setReferenceId(
                request.referenceId());
        notification.setReferenceType(
                request.referenceType());
        notification.setIsRead(false);

        return repository.save(notification);
    }

    // 2. GET USER NOTIFICATIONS
    public Page<Notification> getNotifications(
            Long companyId,
            Long userId,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters");
        }

        Pageable pageable = PageRequest.of(page, size);

        return repository
                .findAllByCompanyIdAndUserIdOrderByCreatedAtDesc(
                        companyId,
                        userId,
                        pageable);
    }

    // 3. GET UNREAD COUNT
    public long getUnreadCount(
            Long companyId,
            Long userId) {

        return repository
                .countByCompanyIdAndUserIdAndIsReadFalse(
                        companyId,
                        userId);
    }

    // 4. MARK ONE NOTIFICATION AS READ
    @Transactional
    public Notification markAsRead(
            Long notificationId,
            Long companyId,
            Long userId) {

        Notification notification = repository
                .findByIdAndCompanyIdAndUserId(
                        notificationId,
                        companyId,
                        userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification not found"));

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification.setReadAt(LocalDateTime.now());
        }

        return repository.save(notification);
    }

    // 5. MARK ALL AS READ

    @Transactional
    public int markAllAsRead(
            Long companyId,
            Long userId) {

        return repository.markAllAsRead(
                companyId,
                userId,
                LocalDateTime.now()
        );
    }


    // 6. DELETE NOTIFICATION
    @Transactional
    public void deleteNotification(
            Long notificationId,
            Long companyId,
            Long userId) {

        Notification notification = repository
                .findByIdAndCompanyIdAndUserId(
                        notificationId,
                        companyId,
                        userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification not found"));

        repository.delete(notification);
    }
}
