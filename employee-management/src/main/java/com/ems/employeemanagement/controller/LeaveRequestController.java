package com.ems.employeemanagement.controller;

import com.ems.employeemanagement.dto.LeaveRequestDTO;
import com.ems.employeemanagement.dto.LeaveStatusUpdateRequest;
import com.ems.employeemanagement.service.LeaveRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/leave")
@RequiredArgsConstructor
@Tag(name = "Leave Requests", description = "Apply for and manage leave requests")
@SecurityRequirement(name = "bearerAuth")
public class LeaveRequestController {

    private final LeaveRequestService leaveRequestService;

    @PostMapping
    @Operation(summary = "Submit a new leave request")
    public ResponseEntity<LeaveRequestDTO> create(@Valid @RequestBody LeaveRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leaveRequestService.create(dto));
    }

    @GetMapping
    @Operation(summary = "List leave requests (optionally filter by employeeId), paginated")
    public ResponseEntity<Page<LeaveRequestDTO>> getAll(
            @RequestParam(required = false) Long employeeId,
            @PageableDefault(size = 10, sort = "leaveId") Pageable pageable) {
        return ResponseEntity.ok(leaveRequestService.getAll(employeeId, pageable));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Approve or reject a leave request (ADMIN only)")
    public ResponseEntity<LeaveRequestDTO> updateStatus(@PathVariable Long id,
                                                        @Valid @RequestBody LeaveStatusUpdateRequest request) {
        return ResponseEntity.ok(leaveRequestService.updateStatus(id, request.getStatus()));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Cancel a pending leave request")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        leaveRequestService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
