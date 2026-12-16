
package com.durozen.workpulse.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "leave_types",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_company_leave_type",
                        columnNames = {"company_id", "name"}
                )
        }
)
public class LeaveType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "annual_entitlement")
    private Integer annualEntitlement;

    @Column(name = "paid_leave")
    private Boolean paidLeave = true;

    @Column(nullable = false)
    private Boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        createdAt = LocalDateTime.now();

        if (paidLeave == null) paidLeave = true;
        if (active == null) active = true;
    }

    public Long getId() { return id; }

    public Long getCompanyId() { return companyId; }
    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public String getName() { return name; }
    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getAnnualEntitlement() {
        return annualEntitlement;
    }
    public void setAnnualEntitlement(Integer annualEntitlement) {
        this.annualEntitlement = annualEntitlement;
    }

    public Boolean getPaidLeave() { return paidLeave; }
    public void setPaidLeave(Boolean paidLeave) {
        this.paidLeave = paidLeave;
    }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) {
        this.active = active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
