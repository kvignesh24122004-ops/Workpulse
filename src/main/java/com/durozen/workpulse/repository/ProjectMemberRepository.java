
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.ProjectMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectMemberRepository
        extends JpaRepository<ProjectMember, Long> {

    List<ProjectMember> findAllByProjectIdAndCompanyId(
            Long projectId, Long companyId);

    List<ProjectMember> findAllByUserIdAndCompanyId(
            Long userId, Long companyId);

    Optional<ProjectMember> findByProjectIdAndUserIdAndCompanyId(
            Long projectId, Long userId, Long companyId);

    boolean existsByProjectIdAndUserIdAndCompanyId(
            Long projectId, Long userId, Long companyId);
}
