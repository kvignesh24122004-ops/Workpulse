package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CorrectionReviewRequest(

        boolean approved,

        @NotBlank(message = "Review comment is required")
        @Size(max = 1000)
        String reviewComment

) {}