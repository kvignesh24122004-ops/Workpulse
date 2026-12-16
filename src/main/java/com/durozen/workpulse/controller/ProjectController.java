
package com.durozen.workpulse.controller;

import com.durozen.workpulse.dto.*;
import com.durozen.workpulse.entity.*;
import com.durozen.workpulse.service.ProjectService;
import com.durozen.workpulse.security.WorkpulseUserDetails;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    private String getRole(Authentication authentication) {
        return authentication.getAuthorities()
                .stream()
                .findFirst()
                .orElseThrow()
                .getAuthority()
                .replace("ROLE_", "");
    }

    // 1. CREATE PROJECT
    @PostMapping
    public Project createProject(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody ProjectRequest request) {

        return projectService.createProject(
                user.getId(),
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 2. VIEW COMPANY PROJECTS
    @GetMapping("/company/{companyId}")
    public List<Project> getCompanyProjects(
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        return projectService.getCompanyProjects(
                user.getCompanyId(),
                getRole(authentication)
        );
    }

    // 3. VIEW MY PROJECTS
    @GetMapping("/my")
    public List<ProjectMember> getMyProjects(
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return projectService.getMyProjects(
                user.getId(),
                user.getCompanyId()
        );
    }

    // 4. ASSIGN TEAM MEMBER
    @PostMapping("/{projectId}/members")
    public ProjectMember addMember(
            @PathVariable Long projectId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody ProjectMemberRequest request) {

        return projectService.addMember(
                projectId,
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 5. VIEW TEAM MEMBERS
    @GetMapping("/{projectId}/members")
    public List<ProjectMember> getMembers(
            @PathVariable Long projectId,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return projectService.getMembers(
                projectId,
                user.getCompanyId()
        );
    }

    // 6. CREATE MILESTONE
    @PostMapping("/{projectId}/milestones")
    public ProjectMilestone addMilestone(
            @PathVariable Long projectId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody MilestoneRequest request) {

        return projectService.addMilestone(
                projectId,
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 7. VIEW MILESTONES
    @GetMapping("/{projectId}/milestones")
    public List<ProjectMilestone> getMilestones(
            @PathVariable Long projectId,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return projectService.getMilestones(
                projectId,
                user.getCompanyId()
        );
    }

    // 8. UPDATE MILESTONE
    @PutMapping("/{projectId}/milestones/{milestoneId}")
    public ProjectMilestone updateMilestone(
            @PathVariable Long projectId,
            @PathVariable Long milestoneId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication,
            @Valid @RequestBody MilestoneStatusRequest request) {

        return projectService.updateMilestone(
                projectId,
                milestoneId,
                user.getCompanyId(),
                getRole(authentication),
                request
        );
    }

    // 9. MAP EXISTING TASK TO PROJECT
    @PostMapping("/{projectId}/tasks/{taskId}")
    public Task mapTask(
            @PathVariable Long projectId,
            @PathVariable Long taskId,
            @AuthenticationPrincipal WorkpulseUserDetails user,
            Authentication authentication) {

        return projectService.mapTask(
                projectId,
                taskId,
                user.getCompanyId(),
                getRole(authentication)
        );
    }

    // 10. PROJECT REPORT
    @GetMapping("/{projectId}/report")
    public Map<String, Object> getProjectReport(
            @PathVariable Long projectId,
            @AuthenticationPrincipal WorkpulseUserDetails user) {

        return projectService.getProjectReport(
                projectId,
                user.getCompanyId()
        );
    }
}
