
package com.durozen.workpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record NotificationRequest(

        @NotNull
        Long userId,

        @NotBlank
        @Size(max = 200)
        String title,

        @NotBlank
        String message,

        @NotBlank
        @Size(max = 50)
        String notificationType,

        Long referenceId,

        @Size(max = 50)
        String referenceType

) {}
