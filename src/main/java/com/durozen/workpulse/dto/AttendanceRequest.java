
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class AttendanceRequest {

    @NotNull(message = "Shift ID is required")
    @Positive
    private Long shiftId;

    public AttendanceRequest() {
    }

    public Long getShiftId() {
        return shiftId;
    }

    public void setShiftId(Long shiftId) {
        this.shiftId = shiftId;
    }
}
