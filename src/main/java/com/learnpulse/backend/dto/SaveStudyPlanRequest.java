package com.learnpulse.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaveStudyPlanRequest {

    private String title;
    private String examDate;
    private Integer dailyHours;
    private String subjects;

    @NotBlank(message = "Plan content is required")
    private String planJson;
}
