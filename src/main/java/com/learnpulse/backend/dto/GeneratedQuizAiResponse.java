package com.learnpulse.backend.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.learnpulse.backend.ai.FlexibleQuizResponseDeserializer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonDeserialize(using = FlexibleQuizResponseDeserializer.class)
public class GeneratedQuizAiResponse {

    private String title;

    @NotEmpty(message = "Generated questions list cannot be empty")
    @Valid
    private List<GeneratedQuizQuestionDto> questions;
}
