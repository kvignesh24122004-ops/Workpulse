package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.Task;
import com.durozen.workpulse.entity.TaskAttachment;
import com.durozen.workpulse.entity.TaskComment;
import com.durozen.workpulse.security.WorkpulseUserDetails;
import com.durozen.workpulse.service.TaskService;

import jakarta.validation.Valid;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // Get authenticated user's role
    private String getRole(Authentication authentication) {
        return authentication.getAuthorities()
                .stream()
                .findFirst()
                .orElseThrow(() ->
                        new IllegalStateException("User role not found"))
                .getAuthority()
                .replace("ROLE_", "");
    }

    // 1. CREATE TASK
    @PostMapping
    public Task createTask(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody TaskRequest request) {

        return taskService.createTask(
                user.getId(),
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 2. VIEW MY TASKS
    @GetMapping("/my")
    public List<Task> getMyTasks(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return taskService.getMyTasks(
                user.getId(),
                user.getCompanyId()
        );
    }

    // 3. VIEW COMPANY TASKS
    @GetMapping("/company")
    public List<Task> getCompanyTasks(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        return taskService.getCompanyTasks(
                user.getCompanyId(),
                getRole(authentication)
        );
    }

    // 4. UPDATE TASK PROGRESS
    @PutMapping("/{id}/progress")
    public Task updateProgress(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody TaskProgressRequest request) {

        return taskService.updateProgress(
                id,
                user.getId(),
                user.getCompanyId(),
                request
        );
    }

    // 5. SUBMIT TASK FOR REVIEW
    @PostMapping("/{id}/submit")
    public Task submitTask(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return taskService.submitTask(
                id,
                user.getId(),
                user.getCompanyId()
        );
    }

    // 6. APPROVE OR REQUEST REWORK
    @PostMapping("/{id}/review")
    public Task reviewTask(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody TaskReviewRequest request) {

        return taskService.reviewTask(
                id,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 7. ADD TASK COMMENT
    @PostMapping("/{id}/comments")
    public TaskComment addComment(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            @Valid @RequestBody TaskCommentRequest request) {

        return taskService.addComment(
                id,
                user.getId(),
                user.getCompanyId(),
                request
        );
    }

    // 8. VIEW TASK COMMENTS
    @GetMapping("/{id}/comments")
    public List<TaskComment> getComments(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return taskService.getComments(
                id,
                user.getId(),
                user.getCompanyId()
        );
    }

    // 9. UPLOAD TASK FILE ATTACHMENT (Step 16.2)
    @PostMapping(
            value = "/{id}/attachments",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<TaskAttachment> uploadAttachment(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {

        TaskAttachment saved = taskService.uploadAttachment(
                id,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication),
                file
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // 10. LIST TASK ATTACHMENTS
    @GetMapping("/{id}/attachments")
    public List<TaskAttachment> getAttachments(
            @PathVariable Long id,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        return taskService.getAttachments(
                id,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication)
        );
    }

    // 11. DOWNLOAD TASK ATTACHMENT
    @GetMapping("/{id}/attachments/{attachmentId}/download")
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable Long id,
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        TaskService.LoadedAttachment loaded = taskService.downloadAttachment(
                id,
                attachmentId,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication)
        );

        String contentType = loaded.metadata().getContentType() != null
                ? loaded.metadata().getContentType()
                : "application/octet-stream";

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + loaded.metadata().getOriginalFilename() + "\""
                )
                .body(loaded.resource());
    }

    // 12. DELETE TASK ATTACHMENT
    @DeleteMapping("/{id}/attachments/{attachmentId}")
    public Map<String, String> deleteAttachment(
            @PathVariable Long id,
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        taskService.deleteAttachment(
                id,
                attachmentId,
                user.getId(),
                user.getCompanyId(),
                getRole(authentication)
        );

        return Map.of("message", "Attachment deleted successfully");
    }
}