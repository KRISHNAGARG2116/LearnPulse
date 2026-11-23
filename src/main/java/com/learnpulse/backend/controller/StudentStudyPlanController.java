package com.learnpulse.backend.controller;

import com.learnpulse.backend.dto.ApiResponse;
import com.learnpulse.backend.dto.SaveStudyPlanRequest;
import com.learnpulse.backend.dto.StudentStudyPlanDTO;
import com.learnpulse.backend.entity.StudentStudyPlan;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.exception.ResourceNotFoundException;
import com.learnpulse.backend.repository.StudentStudyPlanRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/student/study-plans")
@RequiredArgsConstructor
@Tag(name = "Student Study Plan Persistence", description = "Endpoints for students to persist, retrieve, and manage personalized study plans")
@SecurityRequirement(name = "bearerAuth")
public class StudentStudyPlanController {

    private final StudentStudyPlanRepository studyPlanRepository;

    @GetMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get Saved Study Plans", description = "Retrieves all saved study plans for the authenticated student")
    public ResponseEntity<ApiResponse<List<StudentStudyPlanDTO>>> getStudyPlans(
            @AuthenticationPrincipal User student) {

        List<StudentStudyPlanDTO> plans = studyPlanRepository.findByStudentIdOrderByCreatedAtDesc(student.getId())
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Study plans retrieved successfully", plans));
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Save Study Plan", description = "Persists a generated study plan to student library")
    public ResponseEntity<ApiResponse<StudentStudyPlanDTO>> saveStudyPlan(
            @AuthenticationPrincipal User student,
            @Valid @RequestBody SaveStudyPlanRequest request) {

        StudentStudyPlan plan = StudentStudyPlan.builder()
                .student(student)
                .title(request.getTitle())
                .examDate(request.getExamDate())
                .dailyHours(request.getDailyHours())
                .subjects(request.getSubjects())
                .planJson(request.getPlanJson())
                .build();

        StudentStudyPlan saved = studyPlanRepository.save(plan);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Study plan saved successfully", toDTO(saved)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Delete Study Plan", description = "Removes a saved study plan")
    public ResponseEntity<ApiResponse<Void>> deleteStudyPlan(
            @AuthenticationPrincipal User student,
            @PathVariable UUID id) {

        StudentStudyPlan plan = studyPlanRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Study plan not found with ID: " + id));

        if (!plan.getStudent().getId().equals(student.getId())) {
            throw new ResourceNotFoundException("Study plan not found with ID: " + id);
        }

        studyPlanRepository.delete(plan);
        return ResponseEntity.ok(ApiResponse.success("Study plan deleted successfully", null));
    }

    private StudentStudyPlanDTO toDTO(StudentStudyPlan plan) {
        return StudentStudyPlanDTO.builder()
                .id(plan.getId())
                .title(plan.getTitle())
                .examDate(plan.getExamDate())
                .dailyHours(plan.getDailyHours())
                .subjects(plan.getSubjects())
                .planJson(plan.getPlanJson())
                .createdAt(plan.getCreatedAt())
                .build();
    }
}
