
package com.durozen.workpulse.controller;

import com.durozen.workpulse.entity.Notification;
import com.durozen.workpulse.service.NotificationService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(
            NotificationService service) {
        this.service = service;
    }

    // 1. GET ALL MY NOTIFICATIONS
    @GetMapping
    public Page<Notification> getNotifications(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return service.getNotifications(
                user.getCompanyId(),
                user.getId(),
                page,
                size);
    }

    // 2. GET UNREAD NOTIFICATION COUNT
    @GetMapping("/unread-count")
    public long getUnreadCount(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return service.getUnreadCount(
                user.getCompanyId(),
                user.getId());
    }

    // 3. MARK ONE NOTIFICATION AS READ
    @PutMapping("/{id}/read")
    public Notification markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return service.markAsRead(
                id,
                user.getCompanyId(),
                user.getId());
    }

    // 4. MARK ALL NOTIFICATIONS AS READ
    @PutMapping("/read-all")
    public String markAllAsRead(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        int updated = service.markAllAsRead(
                user.getCompanyId(),
                user.getId());

        return updated + " notifications marked as read";
    }

    // 5. DELETE ONE NOTIFICATION
    @DeleteMapping("/{id}")
    public String deleteNotification(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        service.deleteNotification(
                id,
                user.getCompanyId(),
                user.getId());

        return "Notification deleted successfully";
    }
}
