
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.ProjectMilestone;
import jakarta.validation.constraints.NotNull;

public record MilestoneStatusRequest(

        @NotNull
        ProjectMilestone.MilestoneStatus status

) {}
