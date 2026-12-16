
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.ProjectMilestone;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectMilestoneRepository
        extends JpaRepository<ProjectMilestone, Long> {

    List<ProjectMilestone>
    findAllByProjectIdAndCompanyIdOrderByTargetDateAsc(
            Long projectId, Long companyId);

    Optional<ProjectMilestone> findByIdAndProjectIdAndCompanyId(
            Long id, Long projectId, Long companyId);
}
