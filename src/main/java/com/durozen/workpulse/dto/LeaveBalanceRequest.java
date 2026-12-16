
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;

public record LeaveBalanceRequest(

        @NotNull
        Long employeeId,

        @NotNull
        Long leaveTypeId,

        @NotNull
        Integer leaveYear,

        @NotNull
        @Min(0)
        Integer allocatedDays

) {}
