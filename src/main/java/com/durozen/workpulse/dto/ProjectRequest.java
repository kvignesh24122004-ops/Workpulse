
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record ProjectRequest(

        @NotBlank
        @Size(max = 200)
        String projectName,

        String description,

        Long projectManagerId,

        @NotNull
        LocalDate startDate,

        @NotNull
        LocalDate deadline

) {}
