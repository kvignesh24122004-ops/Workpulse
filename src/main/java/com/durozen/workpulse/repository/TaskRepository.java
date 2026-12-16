
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TaskRepository
        extends JpaRepository<Task, Long> {

    Optional<Task> findByIdAndCompanyId(
            Long id, Long companyId);

    List<Task> findAllByCompanyIdOrderByCreatedAtDesc(
            Long companyId);

    List<Task> findAllByAssignedToAndCompanyIdOrderByDueDateAsc(
            Long assignedTo, Long companyId);

    List<Task> findAllByCreatedByAndCompanyId(
            Long createdBy, Long companyId);

    List<Task> findAllByProjectIdAndCompanyId(
            Long projectId, Long companyId);

    long countByProjectIdAndCompanyId(
            Long projectId, Long companyId);

    long countByProjectIdAndCompanyIdAndStatus(
            Long projectId,
            Long companyId,
            Task.TaskStatus status);

    long countByCompanyIdAndStatus(
            Long companyId, Task.TaskStatus status);
}
