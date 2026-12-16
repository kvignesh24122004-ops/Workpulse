
package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository
        extends JpaRepository<Employee, Long> {

    List<Employee> findAllByCompany_Id(Long companyId);

    Optional<Employee> findByIdAndCompany_Id(
            Long id,
            Long companyId
    );

    Optional<Employee> findByUser_Id(Long userId);

    boolean existsByCompany_IdAndEmployeeCode(
            Long companyId,
            String employeeCode
    );

    Optional<Employee> findByCompany_IdAndEmployeeCode(
            Long companyId,
            String employeeCode
    );

    // Step 14.8: Count active employees
    long countByCompany_IdAndStatus(
            Long companyId,
            String status
    );
}
