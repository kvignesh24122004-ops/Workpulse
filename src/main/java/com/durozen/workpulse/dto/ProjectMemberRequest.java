
package com.durozen.workpulse.dto;

import com.durozen.workpulse.entity.ProjectMember;
import jakarta.validation.constraints.NotNull;

public record ProjectMemberRequest(

        @NotNull
        Long userId,

        @NotNull
        ProjectMember.MemberRole role

) {}
