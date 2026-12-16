package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final TaskAttachmentRepository attachmentRepository;
    private final NotificationService notificationService;
    private final SubscriptionAccessService subscriptionAccessService;
    private final FileStorageService fileStorageService;

    public TaskService(
            TaskRepository taskRepository,
            TaskCommentRepository commentRepository,
            TaskAttachmentRepository attachmentRepository,
            NotificationService notificationService,
            SubscriptionAccessService subscriptionAccessService,
            FileStorageService fileStorageService) {

        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.notificationService = notificationService;
        this.subscriptionAccessService = subscriptionAccessService;
        this.fileStorageService = fileStorageService;
    }

    private Task getTask(Long taskId, Long companyId) {
        return taskRepository
                .findByIdAndCompanyId(taskId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Task not found"));
    }

    private void requireManager(String role) {
        if (!List.of("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER").contains(role)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to manage tasks");
        }
    }

    private void verifyTaskParticipantOrManager(
            Task task,
            Long userId,
            String role) {

        boolean isManager = List.of("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER")
                .contains(role);
        boolean isParticipant = task.getAssignedTo().equals(userId)
                || task.getCreatedBy().equals(userId);

        if (!isManager && !isParticipant) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access attachments for this task"
            );
        }
    }

    // 1. CREATE TASK
    @Transactional
    public Task createTask(
            Long userId,
            Long companyId,
            String role,
            TaskRequest request) {

        subscriptionAccessService.validateTaskAccess(companyId);
        requireManager(role);

        if (request.startDate() != null &&
                request.dueDate() != null &&
                request.dueDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Due date cannot be before start date");
        }

        Task task = new Task();
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setCompanyId(companyId);
        task.setCreatedBy(userId);
        task.setAssignedTo(request.assignedTo());
        task.setPriority(request.priority());
        task.setStatus(Task.TaskStatus.ASSIGNED);
        task.setProgressPercentage(0);
        task.setStartDate(request.startDate());
        task.setDueDate(request.dueDate());

        Task savedTask = taskRepository.save(task);

        notificationService.createNotification(
                savedTask.getCompanyId(),
                new NotificationRequest(
                        savedTask.getAssignedTo(),
                        "New Task Assigned",
                        "A new task '" + savedTask.getTitle() + "' has been assigned to you.",
                        "TASK_ASSIGNED",
                        savedTask.getId(),
                        "TASK"
                )
        );

        return savedTask;
    }

    // 2. VIEW MY TASKS
    @Transactional(readOnly = true)
    public List<Task> getMyTasks(Long userId, Long companyId) {
        return taskRepository
                .findAllByAssignedToAndCompanyIdOrderByDueDateAsc(
                        userId, companyId);
    }

    // 3. VIEW COMPANY TASKS
    @Transactional(readOnly = true)
    public List<Task> getCompanyTasks(Long companyId, String role) {
        requireManager(role);
        return taskRepository
                .findAllByCompanyIdOrderByCreatedAtDesc(companyId);
    }

    // 4. UPDATE PROGRESS
    @Transactional
    public Task updateProgress(
            Long taskId,
            Long userId,
            Long companyId,
            TaskProgressRequest request) {

        subscriptionAccessService.validateTaskAccess(companyId);
        Task task = getTask(taskId, companyId);

        if (!task.getAssignedTo().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only update your assigned tasks");
        }

        if (task.getStatus() == Task.TaskStatus.COMPLETED ||
                task.getStatus() == Task.TaskStatus.SUBMITTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task cannot be updated in its current status");
        }

        task.setProgressPercentage(request.progressPercentage());
        task.setStatus(Task.TaskStatus.IN_PROGRESS);
        return taskRepository.save(task);
    }

    // 5. SUBMIT TASK FOR REVIEW
    @Transactional
    public Task submitTask(
            Long taskId,
            Long userId,
            Long companyId) {

        subscriptionAccessService.validateTaskAccess(companyId);
        Task task = getTask(taskId, companyId);

        if (!task.getAssignedTo().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not assigned to this task");
        }

        if (task.getStatus() == Task.TaskStatus.COMPLETED ||
                task.getStatus() == Task.TaskStatus.SUBMITTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task cannot be submitted");
        }

        if (task.getProgressPercentage() != 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Set progress to 100 before submission");
        }

        task.setStatus(Task.TaskStatus.SUBMITTED);
        task.setSubmittedAt(LocalDateTime.now());
        return taskRepository.save(task);
    }

    // 6. APPROVE OR REQUEST REWORK
    @Transactional
    public Task reviewTask(
            Long taskId,
            Long reviewerId,
            Long companyId,
            String role,
            TaskReviewRequest request) {

        subscriptionAccessService.validateTaskAccess(companyId);
        requireManager(role);
        Task task = getTask(taskId, companyId);

        if (task.getStatus() != Task.TaskStatus.SUBMITTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only submitted tasks can be reviewed");
        }

        task.setReviewedBy(reviewerId);
        task.setReviewedAt(LocalDateTime.now());
        task.setReviewFeedback(request.feedback());

        if (request.approved()) {
            task.setStatus(Task.TaskStatus.COMPLETED);
            task.setProgressPercentage(100);
        } else {
            task.setStatus(Task.TaskStatus.REWORK);
            task.setProgressPercentage(0);
        }

        Task savedTask = taskRepository.save(task);

        notificationService.createNotification(
                savedTask.getCompanyId(),
                new NotificationRequest(
                        savedTask.getAssignedTo(),
                        request.approved() ? "Task Approved" : "Task Rework Requested",
                        "Task '" + savedTask.getTitle() + "' has been reviewed: " + request.feedback(),
                        "TASK_UPDATED",
                        savedTask.getId(),
                        "TASK"
                )
        );

        return savedTask;
    }

    // 7. ADD COMMENT
    @Transactional
    public TaskComment addComment(
            Long taskId,
            Long userId,
            Long companyId,
            TaskCommentRequest request) {

        subscriptionAccessService.validateTaskAccess(companyId);
        Task task = getTask(taskId, companyId);

        if (!task.getAssignedTo().equals(userId)
                && !task.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot comment on this task");
        }

        TaskComment comment = new TaskComment();
        comment.setTaskId(taskId);
        comment.setUserId(userId);
        comment.setCompanyId(companyId);
        comment.setComment(request.comment());
        return commentRepository.save(comment);
    }

    // 8. VIEW COMMENTS
    @Transactional(readOnly = true)
    public List<TaskComment> getComments(
            Long taskId,
            Long userId,
            Long companyId) {

        Task task = getTask(taskId, companyId);
        if (!task.getAssignedTo().equals(userId)
                && !task.getCreatedBy().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot view these comments");
        }

        return commentRepository
                .findAllByTaskIdAndCompanyIdOrderByCreatedAtAsc(
                        taskId, companyId);
    }

    // ==========================================
    // STEP 16.2: TASK FILE ATTACHMENTS
    // ==========================================

    // 9. UPLOAD ATTACHMENT
    @Transactional
    public TaskAttachment uploadAttachment(
            Long taskId,
            Long userId,
            Long companyId,
            String role,
            MultipartFile file) {

        subscriptionAccessService.validateTaskAccess(companyId);
        Task task = getTask(taskId, companyId);
        verifyTaskParticipantOrManager(task, userId, role);

        FileStorageService.StoredFileInfo stored =
                fileStorageService.storeTaskFile(companyId, taskId, file);

        TaskAttachment attachment = new TaskAttachment();
        attachment.setTaskId(taskId);
        attachment.setCompanyId(companyId);
        attachment.setUploadedBy(userId);
        attachment.setOriginalFilename(stored.originalFilename());
        attachment.setStorageKey(stored.storageKey());
        attachment.setContentType(stored.contentType());
        attachment.setFileSize(stored.fileSize());

        return attachmentRepository.save(attachment);
    }

    // 10. LIST ATTACHMENTS
    @Transactional(readOnly = true)
    public List<TaskAttachment> getAttachments(
            Long taskId,
            Long userId,
            Long companyId,
            String role) {

        Task task = getTask(taskId, companyId);
        verifyTaskParticipantOrManager(task, userId, role);

        return attachmentRepository.findAllByTaskIdAndCompanyId(taskId, companyId);
    }

    // 11. DOWNLOAD ATTACHMENT
    @Transactional(readOnly = true)
    public LoadedAttachment downloadAttachment(
            Long taskId,
            Long attachmentId,
            Long userId,
            Long companyId,
            String role) {

        Task task = getTask(taskId, companyId);
        verifyTaskParticipantOrManager(task, userId, role);

        TaskAttachment attachment = attachmentRepository
                .findByIdAndTaskIdAndCompanyId(attachmentId, taskId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Task attachment not found"
                ));

        Resource resource = fileStorageService.loadAsResource(attachment.getStorageKey());
        return new LoadedAttachment(attachment, resource);
    }

    // 12. DELETE ATTACHMENT
    @Transactional
    public void deleteAttachment(
            Long taskId,
            Long attachmentId,
            Long userId,
            Long companyId,
            String role) {

        subscriptionAccessService.validateTaskAccess(companyId);
        Task task = getTask(taskId, companyId);
        verifyTaskParticipantOrManager(task, userId, role);

        TaskAttachment attachment = attachmentRepository
                .findByIdAndTaskIdAndCompanyId(attachmentId, taskId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Task attachment not found"
                ));

        boolean isManager = List.of("COMPANY_ADMIN", "HR_MANAGER", "TEAM_LEADER")
                .contains(role);
        if (!isManager && !attachment.getUploadedBy().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only delete attachments you uploaded"
            );
        }

        fileStorageService.deleteFile(attachment.getStorageKey());
        attachmentRepository.delete(attachment);
    }

    public record LoadedAttachment(
            TaskAttachment metadata,
            Resource resource
    ) {}
}