package com.learnpulse.backend.repository;

import com.learnpulse.backend.entity.StudentStudyPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StudentStudyPlanRepository extends JpaRepository<StudentStudyPlan, UUID> {
    List<StudentStudyPlan> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
}
