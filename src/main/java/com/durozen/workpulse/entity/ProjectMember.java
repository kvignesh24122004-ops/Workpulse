
package com.durozen.workpulse.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "project_members",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_project_member",
                        columnNames = {"project_id", "user_id"}
                )
        }
)
public class ProjectMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MemberRole role;

    @Column(name = "joined_at")
    private LocalDateTime joinedAt;

    public enum MemberRole {
        PROJECT_MANAGER,
        TEAM_LEADER,
        MEMBER
    }

    @PrePersist
    public void onCreate() {
        joinedAt = LocalDateTime.now();

        if (role == null) {
            role = MemberRole.MEMBER;
        }
    }

    public Long getId() { return id; }

    public Long getProjectId() { return projectId; }
    public void setProjectId(Long projectId) {
        this.projectId = projectId;
    }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getCompanyId() { return companyId; }
    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public MemberRole getRole() { return role; }
    public void setRole(MemberRole role) {
        this.role = role;
    }

    public LocalDateTime getJoinedAt() { return joinedAt; }
}
