package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;

public class BreakRequest {

    @NotBlank(message = "Break type is required")
    private String breakType;

    public BreakRequest() {
    }

    public String getBreakType() {
        return breakType;
    }

    public void setBreakType(String breakType) {
        this.breakType = breakType;
    }
}