package com.learnpulse.backend.repository;

import com.learnpulse.backend.entity.StudentFlashcard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StudentFlashcardRepository extends JpaRepository<StudentFlashcard, UUID> {
    List<StudentFlashcard> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
}
