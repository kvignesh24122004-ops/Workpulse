
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.WorkReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface WorkReportRepository
        extends JpaRepository<WorkReport, Long> {

    Optional<WorkReport> findByIdAndCompanyId(
            Long id, Long companyId);

    Optional<WorkReport> findByEmployeeIdAndCompanyIdAndReportDate(
            Long employeeId,
            Long companyId,
            LocalDate reportDate);

    List<WorkReport>
    findAllByEmployeeIdAndCompanyIdOrderByReportDateDesc(
            Long employeeId, Long companyId);

    List<WorkReport>
    findAllByCompanyIdAndStatusOrderByReportDateDesc(
            Long companyId, WorkReport.ReportStatus status);

    List<WorkReport>
    findAllByCompanyIdAndReportDateOrderByCreatedAtDesc(
            Long companyId, LocalDate reportDate);
}
