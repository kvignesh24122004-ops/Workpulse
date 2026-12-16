
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository
        extends JpaRepository<Project, Long> {

    Optional<Project> findByIdAndCompanyId(
            Long id, Long companyId);

    List<Project> findAllByCompanyIdOrderByCreatedAtDesc(
            Long companyId);

    List<Project> findAllByProjectManagerIdAndCompanyId(
            Long managerId, Long companyId);
}
