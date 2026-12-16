
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record HolidayRequest(

        @NotBlank
        @Size(max = 150)
        String holidayName,

        @NotNull
        LocalDate holidayDate,

        String description

) {}
