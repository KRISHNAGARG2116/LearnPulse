package com.learnpulse.backend.controller;

import com.learnpulse.backend.dto.ApiResponse;
import com.learnpulse.backend.dto.CreateFlashcardRequest;
import com.learnpulse.backend.dto.StudentFlashcardDTO;
import com.learnpulse.backend.entity.StudentFlashcard;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.exception.ResourceNotFoundException;
import com.learnpulse.backend.repository.StudentFlashcardRepository;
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
@RequestMapping("/api/student/flashcards")
@RequiredArgsConstructor
@Tag(name = "Student Flashcards Persistence", description = "Endpoints for students to persist and manage custom flashcards")
@SecurityRequirement(name = "bearerAuth")
public class StudentFlashcardController {

    private final StudentFlashcardRepository flashcardRepository;

    @GetMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get Saved Flashcards", description = "Retrieves all saved flashcards for the authenticated student")
    public ResponseEntity<ApiResponse<List<StudentFlashcardDTO>>> getFlashcards(
            @AuthenticationPrincipal User student) {

        List<StudentFlashcardDTO> cards = flashcardRepository.findByStudentIdOrderByCreatedAtDesc(student.getId())
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Flashcards retrieved successfully", cards));
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Save Flashcard", description = "Persists a new flashcard to student's library")
    public ResponseEntity<ApiResponse<StudentFlashcardDTO>> saveFlashcard(
            @AuthenticationPrincipal User student,
            @Valid @RequestBody CreateFlashcardRequest request) {

        StudentFlashcard flashcard = StudentFlashcard.builder()
                .student(student)
                .deckTitle(request.getDeckTitle())
                .question(request.getQuestion())
                .answer(request.getAnswer())
                .build();

        StudentFlashcard saved = flashcardRepository.save(flashcard);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Flashcard saved successfully", toDTO(saved)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Delete Flashcard", description = "Removes a flashcard from student library")
    public ResponseEntity<ApiResponse<Void>> deleteFlashcard(
            @AuthenticationPrincipal User student,
            @PathVariable UUID id) {

        StudentFlashcard card = flashcardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Flashcard not found with ID: " + id));

        if (!card.getStudent().getId().equals(student.getId())) {
            throw new ResourceNotFoundException("Flashcard not found with ID: " + id);
        }

        flashcardRepository.delete(card);
        return ResponseEntity.ok(ApiResponse.success("Flashcard deleted successfully", null));
    }

    private StudentFlashcardDTO toDTO(StudentFlashcard card) {
        return StudentFlashcardDTO.builder()
                .id(card.getId())
                .deckTitle(card.getDeckTitle())
                .question(card.getQuestion())
                .answer(card.getAnswer())
                .createdAt(card.getCreatedAt())
                .build();
    }
}
