
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.TaskAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TaskAttachmentRepository
        extends JpaRepository<TaskAttachment, Long> {

    List<TaskAttachment> findAllByTaskIdAndCompanyId(
            Long taskId, Long companyId);

    Optional<TaskAttachment> findByIdAndTaskIdAndCompanyId(
            Long id, Long taskId, Long companyId);
}
