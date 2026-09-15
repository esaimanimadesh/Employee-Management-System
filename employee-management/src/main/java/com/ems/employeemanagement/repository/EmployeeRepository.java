package com.ems.employeemanagement.repository;

import com.ems.employeemanagement.entity.Employee;
import com.ems.employeemanagement.entity.EmployeeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Optional<Employee> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByStatus(EmployeeStatus status);

    @Query("SELECT e.department.departmentName, COUNT(e) FROM Employee e WHERE e.department IS NOT NULL GROUP BY e.department.departmentName")
    List<Object[]> countEmployeesByDepartment();

    @Query("""
           SELECT e FROM Employee e
           WHERE (:search IS NULL OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(e.email) LIKE LOWER(CONCAT('%', :search, '%')))
           AND (:departmentId IS NULL OR e.department.departmentId = :departmentId)
           """)
    Page<Employee> search(@Param("search") String search,
                           @Param("departmentId") Long departmentId,
                           Pageable pageable);
}
