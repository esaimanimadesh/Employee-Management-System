package com.ems.employeemanagement.repository;

import com.ems.employeemanagement.entity.LeaveRequest;
import com.ems.employeemanagement.entity.LeaveStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    Page<LeaveRequest> findByEmployee_EmployeeId(Long employeeId, Pageable pageable);

    long countByStatus(LeaveStatus status);

    @Modifying
    @Transactional
    @Query("DELETE FROM LeaveRequest l WHERE l.employee.employeeId = :employeeId")
    void deleteByEmployeeId(@Param("employeeId") Long employeeId);
}
