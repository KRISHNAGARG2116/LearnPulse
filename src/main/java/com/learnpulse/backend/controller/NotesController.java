package com.learnpulse.backend.controller;

import com.learnpulse.backend.dto.ApiResponse;
import com.learnpulse.backend.dto.NoteDTO;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.service.NotesService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notes")
@RequiredArgsConstructor
@Tag(name = "Notes Management Engine", description = "REST APIs for retrieving lecture notes and learning materials")
public class NotesController {

    private final NotesService notesService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List Notes", description = "Retrieves lecture notes optionally filtered by subjectId or chapterId")
    public ResponseEntity<ApiResponse<List<NoteDTO>>> getNotes(
            @AuthenticationPrincipal User requester,
            @RequestParam(required = false) UUID subjectId,
            @RequestParam(required = false) UUID chapterId) {
        List<NoteDTO> notes = notesService.getNotes(requester, subjectId, chapterId);
        return ResponseEntity.ok(ApiResponse.success("Notes retrieved successfully", notes));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get Note by ID", description = "Retrieves a single note by unique ID")
    public ResponseEntity<ApiResponse<NoteDTO>> getNoteById(@PathVariable UUID id) {
        NoteDTO note = notesService.getNoteById(id);
        return ResponseEntity.ok(ApiResponse.success("Note retrieved successfully", note));
    }
}
