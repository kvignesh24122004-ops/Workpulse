package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface ReportRepository
        extends JpaRepository<Attendance, Long> {

    // ==========================================
    // 1. DAILY ATTENDANCE REPORT
    // ==========================================

    @Query("""
        SELECT
            e.id,
            CONCAT(e.firstName, ' ', COALESCE(e.lastName, '')),
            a.attendanceDate,
            a.clockIn,
            a.clockOut,
            a.workingMinutes,
            a.overtimeMinutes,
            a.status
        FROM Attendance a
        JOIN a.employee e
        WHERE e.company.id = :companyId
          AND a.attendanceDate = :reportDate
        ORDER BY e.firstName
    """)
    List<Object[]> getDailyAttendance(
            @Param("companyId") Long companyId,
            @Param("reportDate") LocalDate reportDate
    );


    // ==========================================
    // 2. MONTHLY ATTENDANCE REPORT
    // ==========================================

    @Query("""
        SELECT
            e.id,
            CONCAT(e.firstName, ' ', COALESCE(e.lastName, '')),
            COUNT(a.id),
            SUM(CASE WHEN a.status = 'PRESENT'
                     THEN 1 ELSE 0 END),
            SUM(CASE WHEN a.status = 'ABSENT'
                     THEN 1 ELSE 0 END),
            SUM(CASE WHEN a.lateMinutes > 0
                     THEN 1 ELSE 0 END),
            SUM(CASE WHEN a.status = 'ON_LEAVE'
                     THEN 1 ELSE 0 END),
            COALESCE(SUM(a.workingMinutes), 0)
        FROM Attendance a
        JOIN a.employee e
        WHERE e.company.id = :companyId
          AND a.attendanceDate BETWEEN :startDate AND :endDate
        GROUP BY e.id, e.firstName, e.lastName
        ORDER BY e.firstName
    """)
    List<Object[]> getMonthlyAttendance(
            @Param("companyId") Long companyId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );


    // ==========================================
    // 3. EMPLOYEE WORKING HOURS REPORT
    // ==========================================

    @Query("""
        SELECT
            e.id,
            CONCAT(e.firstName, ' ', COALESCE(e.lastName, '')),
            COALESCE(SUM(a.workingMinutes), 0),
            COALESCE(SUM(a.overtimeMinutes), 0),
            COALESCE(SUM(a.workingMinutes), 0)
        FROM Attendance a
        JOIN a.employee e
        WHERE e.company.id = :companyId
          AND a.attendanceDate BETWEEN :startDate AND :endDate
        GROUP BY e.id, e.firstName, e.lastName
        ORDER BY e.firstName
    """)
    List<Object[]> getWorkingHours(
            @Param("companyId") Long companyId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );


    // ==========================================
    // 4. TASK COMPLETION REPORT
    // ==========================================

    @Query("""
        SELECT
            t.id,
            t.title,
            CONCAT(
                COALESCE(e.firstName, ''),
                ' ',
                COALESCE(e.lastName, '')
            ),
            p.projectName,
            t.status,
            t.progressPercentage,
            t.priority
        FROM com.durozen.workpulse.entity.Task t
        LEFT JOIN com.durozen.workpulse.entity.Employee e
            ON e.id = t.assignedTo
           AND e.company.id = t.companyId
        LEFT JOIN com.durozen.workpulse.entity.Project p
            ON p.id = t.projectId
           AND p.companyId = t.companyId
        WHERE t.companyId = :companyId
        ORDER BY t.createdAt DESC
    """)
    List<Object[]> getTaskCompletion(
            @Param("companyId") Long companyId
    );


    // ==========================================
    // 5. PROJECT PROGRESS REPORT
    // ==========================================

    @Query("""
        SELECT
            p.id,
            p.projectName,
            p.startDate,
            p.deadline,
            COUNT(t.id),
            SUM(
                CASE WHEN t.status =
                    com.durozen.workpulse.entity.Task.TaskStatus.COMPLETED
                THEN 1 ELSE 0 END
            ),
            SUM(
                CASE WHEN t.id IS NOT NULL AND t.status <>
                     com.durozen.workpulse.entity.Task.TaskStatus.COMPLETED
                THEN 1 ELSE 0 END
            ),
            p.progressPercentage,
            p.status
        FROM com.durozen.workpulse.entity.Project p
        LEFT JOIN com.durozen.workpulse.entity.Task t
            ON t.projectId = p.id
           AND t.companyId = p.companyId
        WHERE p.companyId = :companyId
        GROUP BY
            p.id,
            p.projectName,
            p.startDate,
            p.deadline,
            p.progressPercentage,
            p.status
        ORDER BY p.projectName
    """)
    List<Object[]> getProjectProgress(
            @Param("companyId") Long companyId
    );


    // ==========================================
    // 6. LEAVE SUMMARY REPORT
    // ==========================================

    @Query("""
        SELECT
            e.id,
            CONCAT(e.firstName, ' ', COALESCE(e.lastName, '')),
            COUNT(l.id),
            SUM(
                CASE WHEN l.status =
                    com.durozen.workpulse.entity.LeaveRequest.LeaveStatus.APPROVED
                THEN 1 ELSE 0 END
            ),
            SUM(
                CASE WHEN l.status =
                    com.durozen.workpulse.entity.LeaveRequest.LeaveStatus.REJECTED
                THEN 1 ELSE 0 END
            ),
            SUM(
                CASE WHEN l.status =
                    com.durozen.workpulse.entity.LeaveRequest.LeaveStatus.PENDING
                THEN 1 ELSE 0 END
            ),
            SUM(
                CASE WHEN l.status =
                    com.durozen.workpulse.entity.LeaveRequest.LeaveStatus.APPROVED
                THEN l.totalDays ELSE 0 END
            )
        FROM com.durozen.workpulse.entity.Employee e
        LEFT JOIN com.durozen.workpulse.entity.LeaveRequest l
            ON l.employeeId = e.id
           AND l.companyId = e.company.id
        WHERE e.company.id = :companyId
        GROUP BY e.id, e.firstName, e.lastName
        ORDER BY e.firstName
    """)
    List<Object[]> getLeaveSummary(
            @Param("companyId") Long companyId
    );


    // ==========================================
    // 7. TEAM ACTIVITY REPORT
    // ==========================================

    @Query("""
        SELECT
            tm.id,
            tm.teamName,
            COUNT(DISTINCT e.id),
            COUNT(CASE
                WHEN e.status = 'ACTIVE' THEN e.id
                ELSE NULL
            END),
            COUNT(CASE
                WHEN e.status <> 'ACTIVE' THEN e.id
                ELSE NULL
            END),
            COUNT(DISTINCT t.id),
            COUNT(CASE
                WHEN t.status =
                    com.durozen.workpulse.entity.Task.TaskStatus.COMPLETED
                THEN t.id
                ELSE NULL
            END)
        FROM Team tm
        LEFT JOIN Employee e
            ON e.team.id = tm.id
           AND e.company.id = tm.companyId
        LEFT JOIN Task t
            ON t.assignedTo = e.id
           AND t.companyId = tm.companyId
        WHERE tm.companyId = :companyId
        GROUP BY tm.id, tm.teamName
        ORDER BY tm.teamName
    """)
    List<Object[]> getTeamActivity(
            @Param("companyId") Long companyId
    );

}