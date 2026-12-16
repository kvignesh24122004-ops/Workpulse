
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

public class AttendanceCorrectionRequest {

    private LocalDateTime requestedClockIn;

    private LocalDateTime requestedClockOut;

    @NotBlank(message = "Correction reason is required")
    private String reason;

    public AttendanceCorrectionRequest() {
    }

    public LocalDateTime getRequestedClockIn() {
        return requestedClockIn;
    }

    public void setRequestedClockIn(
            LocalDateTime requestedClockIn) {
        this.requestedClockIn = requestedClockIn;
    }

    public LocalDateTime getRequestedClockOut() {
        return requestedClockOut;
    }

    public void setRequestedClockOut(
            LocalDateTime requestedClockOut) {
        this.requestedClockOut = requestedClockOut;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
