package com.learnpulse.backend.repository;

import com.learnpulse.backend.entity.CodeExplanationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CodeExplanationRecordRepository extends JpaRepository<CodeExplanationRecord, UUID> {
    List<CodeExplanationRecord> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
}
