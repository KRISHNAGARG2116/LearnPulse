package com.learnpulse.backend.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.learnpulse.backend.ai.FlexibleStringListDeserializer;
import jakarta.validation.constraints.NotBlank;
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
public class CodeExplanationResponse {

    @NotBlank(message = "Purpose description cannot be blank.")
    private String purpose;

    @NotEmpty(message = "Step-by-step logic list cannot be empty.")
    @JsonDeserialize(using = FlexibleStringListDeserializer.class)
    private List<String> stepByStepLogic;

    @JsonDeserialize(using = FlexibleStringListDeserializer.class)
    private List<String> variables;

    @JsonDeserialize(using = FlexibleStringListDeserializer.class)
    private List<String> methods;

    @NotBlank(message = "Control flow description cannot be blank.")
    @JsonDeserialize(using = com.learnpulse.backend.ai.FlexibleSingleStringDeserializer.class)
    @com.fasterxml.jackson.annotation.JsonAlias({"control_flow", "flow", "execution_flow"})
    @Builder.Default
    private String controlFlow = "Sequential control flow";

    @NotBlank(message = "Algorithm description cannot be blank.")
    @JsonDeserialize(using = com.learnpulse.backend.ai.FlexibleSingleStringDeserializer.class)
    @com.fasterxml.jackson.annotation.JsonAlias({"algorithmic_approach", "logic", "approach"})
    @Builder.Default
    private String algorithm = "Standard algorithmic logic";

    @NotBlank(message = "Time complexity cannot be blank.")
    @JsonDeserialize(using = com.learnpulse.backend.ai.FlexibleSingleStringDeserializer.class)
    @com.fasterxml.jackson.annotation.JsonAlias({"time_complexity", "time", "complexity"})
    @Builder.Default
    private String timeComplexity = "O(n)";

    @NotBlank(message = "Space complexity cannot be blank.")
    @JsonDeserialize(using = com.learnpulse.backend.ai.FlexibleSingleStringDeserializer.class)
    @com.fasterxml.jackson.annotation.JsonAlias({"space_complexity", "space", "auxiliary_space"})
    @Builder.Default
    private String spaceComplexity = "O(1)";

    @JsonDeserialize(using = FlexibleStringListDeserializer.class)
    private List<String> potentialImprovements;
}
