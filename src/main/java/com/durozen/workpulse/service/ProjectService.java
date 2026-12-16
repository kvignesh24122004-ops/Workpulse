
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final ProjectMilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final SubscriptionAccessService subscriptionAccessService;

    // Constructor Injection
    public ProjectService(
            ProjectRepository projectRepository,
            ProjectMemberRepository memberRepository,
            ProjectMilestoneRepository milestoneRepository,
            TaskRepository taskRepository,
            SubscriptionAccessService subscriptionAccessService) {

        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
        this.subscriptionAccessService = subscriptionAccessService;
    }

    // STEP 14.8.2: Validate Project Management access
    // Project Management is available for ALL subscription plans.
    // Subscription validity is still mandatory.
    private void validateSubscription(Long companyId) {

        subscriptionAccessService.validateProjectAccess(companyId);
    }

    // Get project belonging to company
    private Project getProject(Long id, Long companyId) {

        return projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Project not found"));
    }

    // Manager role validation
    private void requireManager(String role) {

        if (!List.of(
                "COMPANY_ADMIN",
                "HR_MANAGER",
                "TEAM_LEADER"
        ).contains(role)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Not authorized to manage projects");
        }
    }

    // 1. CREATE PROJECT
    @Transactional
    public Project createProject(
            Long userId,
            Long companyId,
            String role,
            ProjectRequest request) {

        validateSubscription(companyId);
        requireManager(role);

        if (request.deadline().isBefore(request.startDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Deadline cannot be before start date");
        }

        Project project = new Project();

        project.setProjectName(request.projectName());
        project.setDescription(request.description());
        project.setCompanyId(companyId);
        project.setCreatedBy(userId);

        project.setProjectManagerId(
                request.projectManagerId() != null
                        ? request.projectManagerId()
                        : userId
        );

        project.setStartDate(request.startDate());
        project.setDeadline(request.deadline());

        project.setStatus(Project.ProjectStatus.PLANNING);
        project.setProgressPercentage(0);

        return projectRepository.save(project);
    }

    // 2. VIEW COMPANY PROJECTS
    @Transactional(readOnly = true)
    public List<Project> getCompanyProjects(
            Long companyId,
            String role) {

        validateSubscription(companyId);
        requireManager(role);

        return projectRepository
                .findAllByCompanyIdOrderByCreatedAtDesc(companyId);
    }

    // 3. VIEW MY PROJECTS
    @Transactional(readOnly = true)
    public List<ProjectMember> getMyProjects(
            Long userId,
            Long companyId) {

        validateSubscription(companyId);

        return memberRepository
                .findAllByUserIdAndCompanyId(userId, companyId);
    }

    // 4. ASSIGN PROJECT MEMBER
    @Transactional
    public ProjectMember addMember(
            Long projectId,
            Long companyId,
            String role,
            ProjectMemberRequest request) {

        validateSubscription(companyId);
        requireManager(role);

        Project project = getProject(projectId, companyId);

        if (memberRepository.existsByProjectIdAndUserIdAndCompanyId(
                projectId,
                request.userId(),
                companyId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Employee already assigned");
        }

        ProjectMember member = new ProjectMember();

        member.setProjectId(project.getId());
        member.setCompanyId(companyId);
        member.setUserId(request.userId());
        member.setRole(request.role());

        return memberRepository.save(member);
    }

    // 5. VIEW PROJECT MEMBERS
    @Transactional(readOnly = true)
    public List<ProjectMember> getMembers(
            Long projectId,
            Long companyId) {

        validateSubscription(companyId);

        getProject(projectId, companyId);

        return memberRepository
                .findAllByProjectIdAndCompanyId(
                        projectId,
                        companyId);
    }

    // 6. CREATE MILESTONE
    @Transactional
    public ProjectMilestone addMilestone(
            Long projectId,
            Long companyId,
            String role,
            MilestoneRequest request) {

        validateSubscription(companyId);
        requireManager(role);

        Project project = getProject(projectId, companyId);

        if (request.targetDate().isBefore(project.getStartDate())
                || request.targetDate().isAfter(project.getDeadline())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Milestone date must be within project dates");
        }

        ProjectMilestone milestone = new ProjectMilestone();

        milestone.setProjectId(projectId);
        milestone.setCompanyId(companyId);
        milestone.setMilestoneName(request.milestoneName());
        milestone.setDescription(request.description());
        milestone.setTargetDate(request.targetDate());

        return milestoneRepository.save(milestone);
    }

    // 7. VIEW MILESTONES
    @Transactional(readOnly = true)
    public List<ProjectMilestone> getMilestones(
            Long projectId,
            Long companyId) {

        validateSubscription(companyId);

        getProject(projectId, companyId);

        return milestoneRepository
                .findAllByProjectIdAndCompanyIdOrderByTargetDateAsc(
                        projectId,
                        companyId);
    }

    // 8. UPDATE MILESTONE STATUS
    @Transactional
    public ProjectMilestone updateMilestone(
            Long projectId,
            Long milestoneId,
            Long companyId,
            String role,
            MilestoneStatusRequest request) {

        validateSubscription(companyId);
        requireManager(role);

        getProject(projectId, companyId);

        ProjectMilestone milestone = milestoneRepository
                .findByIdAndProjectIdAndCompanyId(
                        milestoneId,
                        projectId,
                        companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Milestone not found"));

        milestone.setStatus(request.status());

        if (request.status()
                == ProjectMilestone.MilestoneStatus.COMPLETED) {

            milestone.setCompletedAt(
                    java.time.LocalDateTime.now());

        } else {

            milestone.setCompletedAt(null);
        }

        return milestoneRepository.save(milestone);
    }

    // 9. MAP EXISTING TASK TO PROJECT
    @Transactional
    public Task mapTask(
            Long projectId,
            Long taskId,
            Long companyId,
            String role) {

        validateSubscription(companyId);
        requireManager(role);

        getProject(projectId, companyId);

        Task task = taskRepository
                .findByIdAndCompanyId(taskId, companyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Task not found"));

        if (task.getProjectId() != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Task is already mapped to a project");
        }

        task.setProjectId(projectId);

        return taskRepository.save(task);
    }

    // 10. PROJECT PROGRESS AND REPORT
    @Transactional(readOnly = true)
    public Map<String, Object> getProjectReport(
            Long projectId,
            Long companyId) {

        validateSubscription(companyId);

        Project project = getProject(projectId, companyId);

        List<Task> tasks =
                taskRepository.findAllByProjectIdAndCompanyId(
                        projectId,
                        companyId);

        long totalTasks = tasks.size();

        long completedTasks = tasks.stream()
                .filter(t -> t.getStatus()
                        == Task.TaskStatus.COMPLETED)
                .count();

        int progress = totalTasks == 0 ? 0 :
                (int) tasks.stream()
                        .mapToInt(Task::getProgressPercentage)
                        .average()
                        .orElse(0);

        return Map.of(
                "projectId", projectId,
                "projectName", project.getProjectName(),
                "status", project.getStatus(),
                "totalTasks", totalTasks,
                "completedTasks", completedTasks,
                "pendingTasks", totalTasks - completedTasks,
                "progressPercentage", progress,
                "deadline", project.getDeadline()
        );
    }
}
