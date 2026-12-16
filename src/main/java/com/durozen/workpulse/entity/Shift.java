
package com.durozen.workpulse.entity;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(
        name = "shifts",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_shift_company_name",
                columnNames = {"company_id", "shift_name"}
        )
)
public class Shift {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "shift_name", nullable = false)
    private String shiftName;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "grace_period_minutes", nullable = false)
    private Integer gracePeriodMinutes = 10;

    @Column(name = "required_work_minutes", nullable = false)
    private Integer requiredWorkMinutes = 480;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(nullable = false)
    private boolean active = true;

    public Shift() {
    }

    public Long getId() {
        return id;
    }

    public String getShiftName() {
        return shiftName;
    }

    public void setShiftName(String shiftName) {
        this.shiftName = shiftName;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public Integer getGracePeriodMinutes() {
        return gracePeriodMinutes;
    }

    public void setGracePeriodMinutes(Integer gracePeriodMinutes) {
        this.gracePeriodMinutes = gracePeriodMinutes;
    }

    public Integer getRequiredWorkMinutes() {
        return requiredWorkMinutes;
    }

    public void setRequiredWorkMinutes(Integer requiredWorkMinutes) {
        this.requiredWorkMinutes = requiredWorkMinutes;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
