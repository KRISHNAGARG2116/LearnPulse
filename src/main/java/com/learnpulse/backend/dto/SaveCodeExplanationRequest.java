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
public class SaveCodeExplanationRequest {

    private String language;

    @NotBlank(message = "Code snippet is required")
    private String codeSnippet;

    private String summary;
    private String timeComplexity;
    private String spaceComplexity;
    private String explanationJson;
}
