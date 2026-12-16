package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmployeeAccountRequest(

        @NotBlank(message = "Initial password is required")
        @Size(min = 8, max = 72, message = "Password must contain 8 to 72 characters")
        String password,

        @NotBlank(message = "Role is required")
        @Pattern(
                regexp = "^(HR_MANAGER|TEAM_LEADER|EMPLOYEE)$",
                message = "Role must be HR_MANAGER, TEAM_LEADER, or EMPLOYEE"
        )
        String role

) {}