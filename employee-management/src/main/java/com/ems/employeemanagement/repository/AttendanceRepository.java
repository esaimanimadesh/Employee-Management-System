package com.ems.employeemanagement.repository;

import com.ems.employeemanagement.entity.Attendance;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    Page<Attendance> findByEmployee_EmployeeId(Long employeeId, Pageable pageable);

    Optional<Attendance> findByEmployee_EmployeeIdAndDate(Long employeeId, LocalDate date);

    Page<Attendance> findByDate(LocalDate date, Pageable pageable);

    @Query("SELECT a FROM Attendance a WHERE (:date IS NULL OR a.date = :date) AND (:employeeId IS NULL OR a.employee.employeeId = :employeeId)")
    Page<Attendance> searchAttendance(@Param("date") LocalDate date, @Param("employeeId") Long employeeId, Pageable pageable);

    long countByDate(LocalDate date);

    long countByDateAndCheckOutIsNotNull(LocalDate date);

    @Modifying
    @Transactional
    @Query("DELETE FROM Attendance a WHERE a.employee.employeeId = :employeeId")
    void deleteByEmployeeId(@Param("employeeId") Long employeeId);
}
