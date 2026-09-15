package com.ems.employeemanagement.controller;

import com.ems.employeemanagement.dto.AttendanceDTO;
import com.ems.employeemanagement.dto.CheckInOutRequest;
import com.ems.employeemanagement.service.AttendanceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Check-in / check-out and attendance history")
@SecurityRequirement(name = "bearerAuth")
public class AttendanceController {

    private final AttendanceService attendanceService;

    @PostMapping("/checkin")
    @Operation(summary = "Check in for today")
    public ResponseEntity<AttendanceDTO> checkIn(@Valid @RequestBody CheckInOutRequest request) {
        return ResponseEntity.ok(attendanceService.checkIn(request.getEmployeeId()));
    }

    @PostMapping("/checkout")
    @Operation(summary = "Check out for today")
    public ResponseEntity<AttendanceDTO> checkOut(@Valid @RequestBody CheckInOutRequest request) {
        return ResponseEntity.ok(attendanceService.checkOut(request.getEmployeeId()));
    }

    @GetMapping
    @Operation(summary = "Get all attendance records (supports date and employee filtering, ADMIN only)")
    public ResponseEntity<Page<AttendanceDTO>> getAll(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long employeeId,
            @PageableDefault(size = 10, sort = "date") Pageable pageable) {
        return ResponseEntity.ok(attendanceService.getAll(date, employeeId, pageable));
    }

    @GetMapping("/{employeeId}")
    @Operation(summary = "Get attendance history for an employee (paginated)")
    public ResponseEntity<Page<AttendanceDTO>> getByEmployee(
            @PathVariable Long employeeId,
            @PageableDefault(size = 10, sort = "date") Pageable pageable) {
        return ResponseEntity.ok(attendanceService.getByEmployee(employeeId, pageable));
    }

    @GetMapping("/today/{employeeId}")
    @Operation(summary = "Get today's attendance status for an employee")
    public ResponseEntity<AttendanceDTO> getTodayStatus(@PathVariable Long employeeId) {
        return ResponseEntity.ok(attendanceService.getTodayStatus(employeeId));
    }
}
