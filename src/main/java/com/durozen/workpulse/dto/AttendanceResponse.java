
package com.durozen.workpulse.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class AttendanceResponse {

    private Long id;
    private Long employeeId;
    private LocalDate attendanceDate;
    private LocalDateTime clockIn;
    private LocalDateTime clockOut;
    private Long breakMinutes;
    private Long workingMinutes;
    private Long overtimeMinutes;
    private Long lateMinutes;
    private Long earlyDepartureMinutes;
    private String status;

    public AttendanceResponse() {
    }

    public AttendanceResponse(
            Long id,
            Long employeeId,
            LocalDate attendanceDate,
            LocalDateTime clockIn,
            LocalDateTime clockOut,
            Long breakMinutes,
            Long workingMinutes,
            Long overtimeMinutes,
            Long lateMinutes,
            Long earlyDepartureMinutes,
            String status) {

        this.id = id;
        this.employeeId = employeeId;
        this.attendanceDate = attendanceDate;
        this.clockIn = clockIn;
        this.clockOut = clockOut;
        this.breakMinutes = breakMinutes;
        this.workingMinutes = workingMinutes;
        this.overtimeMinutes = overtimeMinutes;
        this.lateMinutes = lateMinutes;
        this.earlyDepartureMinutes = earlyDepartureMinutes;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public LocalDate getAttendanceDate() {
        return attendanceDate;
    }

    public LocalDateTime getClockIn() {
        return clockIn;
    }

    public LocalDateTime getClockOut() {
        return clockOut;
    }

    public Long getBreakMinutes() {
        return breakMinutes;
    }

    public Long getWorkingMinutes() {
        return workingMinutes;
    }

    public Long getOvertimeMinutes() {
        return overtimeMinutes;
    }

    public Long getLateMinutes() {
        return lateMinutes;
    }

    public Long getEarlyDepartureMinutes() {
        return earlyDepartureMinutes;
    }

    public String getStatus() {
        return status;
    }
}
