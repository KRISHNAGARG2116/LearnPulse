package com.learnpulse.backend.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnpulse.backend.exception.ApiException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Component
public class StructuredAiOutputParser {

    private final ObjectMapper objectMapper;
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    public StructuredAiOutputParser(ObjectMapper objectMapper) {
        ObjectMapper mapper = (objectMapper != null) ? objectMapper.copy() : new ObjectMapper();
        mapper.findAndRegisterModules();
        mapper.configure(com.fasterxml.jackson.core.json.JsonReadFeature.ALLOW_UNESCAPED_CONTROL_CHARS.mappedFeature(), true);
        mapper.configure(com.fasterxml.jackson.core.json.JsonReadFeature.ALLOW_BACKSLASH_ESCAPING_ANY_CHARACTER.mappedFeature(), true);
        mapper.configure(com.fasterxml.jackson.core.json.JsonReadFeature.ALLOW_TRAILING_COMMA.mappedFeature(), true);
        mapper.configure(com.fasterxml.jackson.core.JsonParser.Feature.ALLOW_SINGLE_QUOTES, true);
        mapper.configure(com.fasterxml.jackson.core.JsonParser.Feature.ALLOW_COMMENTS, true);
        mapper.configure(com.fasterxml.jackson.core.JsonParser.Feature.ALLOW_UNQUOTED_FIELD_NAMES, true);
        mapper.configure(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
        this.objectMapper = mapper;
    }

    /**
     * Parses raw AI LLM text response into a validated DTO instance.
     * Handles markdown code fences, extracts JSON, deserializes via Jackson, and executes Jakarta Bean Validation.
     *
     * @param rawAiOutput Raw text returned by LLM
     * @param targetClass Class of target DTO
     * @param <T> Target DTO type
     * @return Validated instance of T
     */
    public <T> T parseAndValidate(String rawAiOutput, Class<T> targetClass) {
        if (!StringUtils.hasText(rawAiOutput)) {
            log.error("AI service returned empty or null text output for target class {}", targetClass.getSimpleName());
            throw new ApiException("AI model returned an empty response. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        // 1. Clean markdown code fences and isolate JSON text
        String jsonText = cleanJsonText(rawAiOutput);

        // 2. Deserialize JSON using Jackson ObjectMapper
        T parsedObject = null;
        try {
            parsedObject = objectMapper.readValue(jsonText, targetClass);
        } catch (Exception ex) {
            if (targetClass == com.learnpulse.backend.dto.GeneratedQuizAiResponse.class) {
                try {
                    com.fasterxml.jackson.databind.JsonNode treeNode = objectMapper.readTree(cleanJsonText(rawAiOutput));
                    com.learnpulse.backend.dto.GeneratedQuizAiResponse quizResp = new FlexibleQuizResponseDeserializer().deserialize(treeNode.traverse(objectMapper), null);
                    if (quizResp != null && quizResp.getQuestions() != null && !quizResp.getQuestions().isEmpty()) {
                        parsedObject = targetClass.cast(quizResp);
                    }
                } catch (Exception e2) {
                    log.warn("Direct flexible quiz deserializer attempt failed: {}", e2.getMessage());
                }
            } else if (targetClass == com.learnpulse.backend.dto.FlashcardResponse.class) {
                try {
                    com.fasterxml.jackson.databind.JsonNode treeNode = objectMapper.readTree(cleanJsonText(rawAiOutput));
                    if (treeNode.isArray()) {
                        List<com.learnpulse.backend.dto.FlashcardDto> cards = objectMapper.readerForListOf(com.learnpulse.backend.dto.FlashcardDto.class).readValue(treeNode);
                        if (cards != null && !cards.isEmpty()) {
                            parsedObject = targetClass.cast(new com.learnpulse.backend.dto.FlashcardResponse(cards));
                        }
                    }
                } catch (Exception e2) {
                    log.warn("Direct flexible flashcard deserializer attempt failed: {}", e2.getMessage());
                }
            }
            if (parsedObject == null) {
                // Attempt recovery from unescaped quotes inside code snippets or markdown backticks
                try {
                    String repairedJson = repairJson(jsonText);
                    parsedObject = objectMapper.readValue(repairedJson, targetClass);
                } catch (Exception retryEx) {
                    log.error("Failed to parse AI output into JSON for class {}. Raw output: '{}'. Initial error: '{}'. Retry error: '{}'",
                            targetClass.getSimpleName(), rawAiOutput, ex.getMessage(), retryEx.getMessage());
                    throw new ApiException("The AI service returned a response in an invalid format. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
                }
            }
        }

        if (parsedObject == null) {
            throw new ApiException("The AI service returned a null object structure.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        // Apply fallback defaults for CodeExplanationResponse if fields were omitted by smaller models
        if (parsedObject instanceof com.learnpulse.backend.dto.CodeExplanationResponse cer) {
            if (!StringUtils.hasText(cer.getAlgorithm())) cer.setAlgorithm("Standard algorithmic logic");
            if (!StringUtils.hasText(cer.getTimeComplexity())) cer.setTimeComplexity("O(n)");
            if (!StringUtils.hasText(cer.getSpaceComplexity())) cer.setSpaceComplexity("O(1)");
            if (!StringUtils.hasText(cer.getControlFlow())) cer.setControlFlow("Sequential control flow");
        }

        // 3. Validate DTO fields using Jakarta Bean Validation
        Set<ConstraintViolation<T>> violations = validator.validate(parsedObject);
        if (!violations.isEmpty()) {
            String errorDetails = violations.stream()
                    .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                    .collect(Collectors.joining("; "));
            log.error("Validation failed for AI generated {} object. Violations: {}", targetClass.getSimpleName(), errorDetails);
            throw new ApiException("The AI service generated output that violates validation rules: " + errorDetails, HttpStatus.INTERNAL_SERVER_ERROR);
        }

        return parsedObject;
    }

    /**
     * Extracts JSON content from raw LLM output, stripping markdown code fences and prose boundaries.
     */
    public String cleanJsonText(String rawText) {
        if (rawText == null) {
            return "";
        }

        String text = rawText.trim();

        // Strip markdown code block wrappers (e.g. ```json ... ``` or ``` ...)
        if (text.startsWith("```")) {
            int firstNewline = text.indexOf('\n');
            if (firstNewline != -1) {
                text = text.substring(firstNewline + 1);
            } else {
                text = text.substring(3);
            }
            if (text.endsWith("```")) {
                text = text.substring(0, text.length() - 3);
            }
            text = text.trim();
        }

        // Locate outer curly braces {} or square brackets [] if extra text exists
        int firstBrace = text.indexOf('{');
        int lastBrace = text.lastIndexOf('}');

        int firstBracket = text.indexOf('[');
        int lastBracket = text.lastIndexOf(']');

        if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
            if (firstBracket == -1 || firstBrace < firstBracket) {
                text = text.substring(firstBrace, lastBrace + 1);
            } else if (lastBracket > firstBracket) {
                text = text.substring(firstBracket, lastBracket + 1);
            }
        } else if (firstBracket != -1 && lastBracket != -1 && lastBracket > firstBracket) {
            text = text.substring(firstBracket, lastBracket + 1);
        }

        return text.trim();
    }

    private static final Pattern PROP_PATTERN = Pattern.compile("^(\\s*\"[a-zA-Z0-9_]+\":\\s*\")(.*)(\"(?:\\s*,)?\\s*)$");
    private static final Pattern ARR_PATTERN = Pattern.compile("^(\\s*\")(.*)(\"(?:\\s*,)?\\s*)$");

    /**
     * Repairs common LLM JSON syntax artifacts like unescaped quotes, string concatenation, and trailing commas.
     */
    public String repairJson(String text) {
        if (!StringUtils.hasText(text)) {
            return text;
        }

        // 1. Strip comments: // ... and /* ... */
        String cleaned = text.replaceAll("(?m)//.*$", "").replaceAll("(?s)/\\*.*?\\*/", "");

        // 2. Remove string concatenations: "foo" + "bar" or "foo"\n + "bar"
        cleaned = cleaned.replaceAll("\"\\s*\\+\\s*\"", " ");
        cleaned = cleaned.replaceAll("\"\\s*\\+\\s*\\n?\\s*\"", " ");


        // 3. Remove trailing commas before ] or }
        cleaned = cleaned.replaceAll(",\\s*([\\]\\}])", "$1");

        // 4. Repair unescaped quotes line by line and close unclosed string lines
        String[] lines = cleaned.split("\n");
        List<String> repairedLines = new ArrayList<>();
        for (String line : lines) {
            String trimmed = line.trim();
            // Close unclosed array string lines: starts with ", has no colon, but doesn't end with " or ",
            if (trimmed.startsWith("\"") && !trimmed.endsWith("\"") && !trimmed.endsWith("\",") && !line.contains("\":")) {
                line = line + "\"";
            }
            repairedLines.add(repairLineQuotes(line));
        }

        // 5. Add missing commas between consecutive array string elements
        StringBuilder intermediate = new StringBuilder();
        for (int i = 0; i < repairedLines.size(); i++) {
            String line = repairedLines.get(i);
            String trimmed = line.trim();
            if ((trimmed.endsWith("\"") || trimmed.endsWith("\\\"")) && !trimmed.endsWith(",")) {
                // Check if next non-empty line starts with a quote (missing comma)
                for (int j = i + 1; j < repairedLines.size(); j++) {
                    String nextTrimmed = repairedLines.get(j).trim();
                    if (nextTrimmed.isEmpty()) continue;
                    if (nextTrimmed.startsWith("\"") && !nextTrimmed.contains("\":")) {
                        line = line + ",";
                    }
                    break;
                }
            }
            intermediate.append(line).append("\n");
        }

        // 6. Final pass for trailing commas before ] or }
        String result = intermediate.toString().replaceAll(",\\s*([\\]\\}])", "$1");

        // 7. Auto-close truncated JSON (dangling keys, open brackets/braces at the end of input)
        result = result.replaceAll(",?\\s*\"[a-zA-Z0-9_]+\":\\s*\\[?\\s*\\Z", "");
        result = result.replaceAll(",\\s*\\Z", "");
        int openCurly = 0;
        int closeCurly = 0;
        int openSq = 0;
        int closeSq = 0;
        for (char c : result.toCharArray()) {
            if (c == '{') openCurly++;
            else if (c == '}') closeCurly++;
            else if (c == '[') openSq++;
            else if (c == ']') closeSq++;
        }
        StringBuilder closer = new StringBuilder(result);
        while (openSq > closeSq) {
            closer.append("\n]");
            closeSq++;
        }
        while (openCurly > closeCurly) {
            closer.append("\n}");
            closeCurly++;
        }
        return closer.toString().trim();
    }

    private String repairLineQuotes(String line) {
        // Match object property: "key": "value...",
        Matcher propMatcher = PROP_PATTERN.matcher(line);
        if (propMatcher.matches()) {
            String prefix = propMatcher.group(1);
            String middle = propMatcher.group(2);
            String suffix = propMatcher.group(3);
            String fixedMiddle = middle.replace("\\\"", "'").replace("\"", "'");
            return prefix + fixedMiddle + suffix;
        }

        // Match array string element: "value...",
        if (!line.contains("\":")) {
            Matcher arrMatcher = ARR_PATTERN.matcher(line);
            if (arrMatcher.matches()) {
                String prefix = arrMatcher.group(1);
                String middle = arrMatcher.group(2);
                String suffix = arrMatcher.group(3);
                String fixedMiddle = middle.replace("\\\"", "'").replace("\"", "'");
                return prefix + fixedMiddle + suffix;
            }
        }

        return line;
    }
}
