package com.learnpulse.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CodeExplanationDTO {
    private UUID id;
    private String language;
    private String codeSnippet;
    private String summary;
    private String timeComplexity;
    private String spaceComplexity;
    private String explanationJson;
    private Instant createdAt;
}
