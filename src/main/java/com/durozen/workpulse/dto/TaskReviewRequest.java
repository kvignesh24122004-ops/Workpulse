
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaskReviewRequest(

        boolean approved,

        @NotBlank
        @Size(max = 2000)
        String feedback

) {}
