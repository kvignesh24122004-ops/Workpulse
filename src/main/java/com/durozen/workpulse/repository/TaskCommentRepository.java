
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.TaskComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskCommentRepository
        extends JpaRepository<TaskComment, Long> {

    List<TaskComment> findAllByTaskIdAndCompanyIdOrderByCreatedAtAsc(
            Long taskId, Long companyId);
}
