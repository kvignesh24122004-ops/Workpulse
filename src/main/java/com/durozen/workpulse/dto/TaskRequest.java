
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.Task;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record TaskRequest(

        @NotBlank
        @Size(max = 200)
        String title,

        String description,

        @NotNull
        Long assignedTo,

        @NotNull
        Task.Priority priority,

        LocalDate startDate,

        @FutureOrPresent
        LocalDate dueDate

) {}
