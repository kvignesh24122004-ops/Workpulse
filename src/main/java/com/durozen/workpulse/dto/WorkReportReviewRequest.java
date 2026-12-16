
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record WorkReportReviewRequest(

        boolean approved,

        @NotBlank
        @Size(max = 5000)
        String feedback

) {}
