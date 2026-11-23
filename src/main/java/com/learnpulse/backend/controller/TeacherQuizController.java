package com.learnpulse.backend.controller;

import com.learnpulse.backend.dto.ApiResponse;
import com.learnpulse.backend.dto.CreateQuizRequest;
import com.learnpulse.backend.dto.TeacherQuestionDTO;
import com.learnpulse.backend.dto.TeacherQuizDTO;
import com.learnpulse.backend.dto.UpdateQuestionRequest;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.service.QuizService;
import com.learnpulse.backend.security.TeacherVerificationGuard;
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

import java.util.UUID;

@RestController
@RequestMapping("/api/teacher")
@RequiredArgsConstructor
@Tag(name = "Teacher Quiz Management", description = "Endpoints for Teachers and Admins to create and manage assessment quizzes")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
public class TeacherQuizController {

    private final QuizService quizService;
    private final TeacherVerificationGuard teacherVerificationGuard;

    @PostMapping("/create-quiz")
    @Operation(summary = "Create a new quiz with nested questions", description = "Creates a quiz and persists all nested questions in a single atomic transaction")
    public ResponseEntity<ApiResponse<TeacherQuizDTO>> createQuiz(
            @AuthenticationPrincipal User creator,
            @Valid @RequestBody CreateQuizRequest request) {

        teacherVerificationGuard.checkVerifiedTeacher(creator);
        TeacherQuizDTO createdQuiz = quizService.createQuiz(creator, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Quiz created successfully", createdQuiz));
    }

    @GetMapping("/quizzes/{id}")
    @Operation(summary = "Get Quiz by ID for Teacher", description = "Retrieves authoritative quiz details including all questions and answers for teacher review")
    public ResponseEntity<ApiResponse<TeacherQuizDTO>> getQuizById(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID id) {

        teacherVerificationGuard.checkVerifiedTeacher(teacher);
        TeacherQuizDTO quiz = quizService.getQuizByIdForTeacher(id);
        return ResponseEntity.ok(ApiResponse.success("Quiz retrieved successfully", quiz));
    }

    @PutMapping("/quizzes/{quizId}/questions/{questionId}")
    @Operation(summary = "Update Question in Quiz", description = "Persists teacher edits to a specific quiz question, updating text, options, and correct answer")
    public ResponseEntity<ApiResponse<TeacherQuestionDTO>> updateQuestion(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID quizId,
            @PathVariable UUID questionId,
            @Valid @RequestBody UpdateQuestionRequest request) {

        teacherVerificationGuard.checkVerifiedTeacher(teacher);
        TeacherQuestionDTO updated = quizService.updateQuestion(teacher, quizId, questionId, request);
        return ResponseEntity.ok(ApiResponse.success("Question updated successfully", updated));
    }

    @DeleteMapping("/quizzes/{quizId}/questions/{questionId}")
    @Operation(summary = "Delete Question from Quiz", description = "Removes a question from a draft quiz and updates total marks")
    public ResponseEntity<ApiResponse<Void>> deleteQuestion(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID quizId,
            @PathVariable UUID questionId) {

        teacherVerificationGuard.checkVerifiedTeacher(teacher);
        quizService.deleteQuestion(teacher, quizId, questionId);
        return ResponseEntity.ok(ApiResponse.success("Question deleted successfully", null));
    }

    @PostMapping("/quizzes/{id}/publish")
    @Operation(summary = "Publish a draft quiz", description = "Transitions a draft quiz to PUBLISHED state so it becomes available to students")
    public ResponseEntity<ApiResponse<TeacherQuizDTO>> publishQuiz(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID id) {

        teacherVerificationGuard.checkVerifiedTeacher(teacher);
        TeacherQuizDTO publishedQuiz = quizService.publishQuiz(teacher, id);
        return ResponseEntity.ok(ApiResponse.success("Quiz published successfully", publishedQuiz));
    }
}
