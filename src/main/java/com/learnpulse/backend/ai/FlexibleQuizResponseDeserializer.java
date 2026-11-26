package com.learnpulse.backend.ai;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;
import com.learnpulse.backend.dto.GeneratedQuizAiResponse;
import com.learnpulse.backend.dto.GeneratedQuizQuestionDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Resilient Jackson deserializer for GeneratedQuizAiResponse.
 * Handles diverse LLM JSON shapes:
 * - Standard JSON Object: { "title": "...", "questions": [...] }
 * - Root JSON Array: [ { "question": "...", "options": [...] }, ... ]
 * - Alternative field keys: "question" vs "questionText", "options" array vs optionA..D,
 *   full-text "correct_answer" vs letter keys "A", "B", "C", "D".
 */
@Slf4j
public class FlexibleQuizResponseDeserializer extends JsonDeserializer<GeneratedQuizAiResponse> {

    @Override
    public GeneratedQuizAiResponse deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        JsonNode root = p.getCodec().readTree(p);
        if (root == null || root.isNull()) {
            return GeneratedQuizAiResponse.builder()
                    .title("AI Generated Assessment")
                    .questions(new ArrayList<>())
                    .build();
        }

        String title = "AI Generated Assessment";
        JsonNode questionsArrayNode = null;

        if (root.isArray()) {
            // Model generated a direct JSON array of questions
            questionsArrayNode = root;
        } else if (root.isObject()) {
            // Check for title
            if (root.hasNonNull("title")) {
                title = root.get("title").asText().trim();
            } else if (root.hasNonNull("quizTitle")) {
                title = root.get("quizTitle").asText().trim();
            }

            // Locate questions array
            if (root.has("questions") && root.get("questions").isArray()) {
                questionsArrayNode = root.get("questions");
            } else if (root.has("quiz") && root.get("quiz").isArray()) {
                questionsArrayNode = root.get("quiz");
            } else if (root.has("data") && root.get("data").isArray()) {
                questionsArrayNode = root.get("data");
            } else if (root.has("items") && root.get("items").isArray()) {
                questionsArrayNode = root.get("items");
            } else {
                // If single question object without array wrapper
                if (root.has("questionText") || root.has("question")) {
                    List<GeneratedQuizQuestionDto> singleList = new ArrayList<>();
                    GeneratedQuizQuestionDto single = parseQuestionNode(root);
                    if (single != null) singleList.add(single);
                    return GeneratedQuizAiResponse.builder().title(title).questions(singleList).build();
                }
            }
        }

        List<GeneratedQuizQuestionDto> questions = new ArrayList<>();
        if (questionsArrayNode != null && questionsArrayNode.isArray()) {
            for (JsonNode item : questionsArrayNode) {
                GeneratedQuizQuestionDto q = parseQuestionNode(item);
                if (q != null) {
                    questions.add(q);
                }
            }
        }

        log.info("FlexibleQuizResponseDeserializer parsed {} valid questions for title '{}'", questions.size(), title);
        return GeneratedQuizAiResponse.builder()
                .title(title)
                .questions(questions)
                .build();
    }

    private GeneratedQuizQuestionDto parseQuestionNode(JsonNode node) {
        if (node == null || !node.isObject()) return null;

        // 1. Question Text
        String qText = "";
        if (node.hasNonNull("questionText")) {
            qText = node.get("questionText").asText().trim();
        } else if (node.hasNonNull("question")) {
            qText = node.get("question").asText().trim();
        } else if (node.hasNonNull("prompt")) {
            qText = node.get("prompt").asText().trim();
        } else if (node.hasNonNull("title")) {
            qText = node.get("title").asText().trim();
        }
        if (!StringUtils.hasText(qText)) return null;

        // 2. Options Extraction
        String optA = "";
        String optB = "";
        String optC = "";
        String optD = "";

        if (node.hasNonNull("optionA") && node.hasNonNull("optionB")) {
            optA = node.get("optionA").asText().trim();
            optB = node.get("optionB").asText().trim();
            optC = node.hasNonNull("optionC") ? node.get("optionC").asText().trim() : "";
            optD = node.hasNonNull("optionD") ? node.get("optionD").asText().trim() : "";
        } else if (node.has("options") && node.get("options").isArray()) {
            JsonNode arr = node.get("options");
            if (arr.size() >= 2) {
                optA = arr.get(0).asText().trim();
                optB = arr.get(1).asText().trim();
                optC = arr.size() >= 3 ? arr.get(2).asText().trim() : "";
                optD = arr.size() >= 4 ? arr.get(3).asText().trim() : "";
            }
        } else if (node.has("choices") && node.get("choices").isArray()) {
            JsonNode arr = node.get("choices");
            if (arr.size() >= 2) {
                optA = arr.get(0).asText().trim();
                optB = arr.get(1).asText().trim();
                optC = arr.size() >= 3 ? arr.get(2).asText().trim() : "";
                optD = arr.size() >= 4 ? arr.get(3).asText().trim() : "";
            }
        }

        // Guarantee 4 distinct non-empty options for MCQs
        if (!StringUtils.hasText(optA)) optA = "Option A";
        if (!StringUtils.hasText(optB)) optB = "Option B";
        if (!StringUtils.hasText(optC)) optC = "Neither of the above";
        if (!StringUtils.hasText(optD)) optD = "None of the above";

        // 3. Correct Answer Key Resolution
        String rawAns = "";
        if (node.hasNonNull("correctAnswer")) {
            rawAns = node.get("correctAnswer").asText().trim();
        } else if (node.hasNonNull("correct_answer")) {
            rawAns = node.get("correct_answer").asText().trim();
        } else if (node.hasNonNull("answer")) {
            rawAns = node.get("answer").asText().trim();
        }

        String finalKey = "A";
        String upperAns = rawAns.toUpperCase();
        if (upperAns.equals("A") || upperAns.startsWith("A.") || upperAns.startsWith("A)")) {
            finalKey = "A";
        } else if (upperAns.equals("B") || upperAns.startsWith("B.") || upperAns.startsWith("B)")) {
            finalKey = "B";
        } else if (upperAns.equals("C") || upperAns.startsWith("C.") || upperAns.startsWith("C)")) {
            finalKey = "C";
        } else if (upperAns.equals("D") || upperAns.startsWith("D.") || upperAns.startsWith("D)")) {
            finalKey = "D";
        } else {
            // If answer is the option text itself
            if (rawAns.equalsIgnoreCase(optB)) finalKey = "B";
            else if (rawAns.equalsIgnoreCase(optC)) finalKey = "C";
            else if (rawAns.equalsIgnoreCase(optD)) finalKey = "D";
            else if (rawAns.equalsIgnoreCase(optA)) finalKey = "A";
            else if (optB.toUpperCase().contains(upperAns)) finalKey = "B";
            else if (optC.toUpperCase().contains(upperAns)) finalKey = "C";
            else if (optD.toUpperCase().contains(upperAns)) finalKey = "D";
            else finalKey = "A"; // Safe fallback
        }

        // 4. Explanation
        String explanation = "Derived directly from document context.";
        if (node.hasNonNull("explanation")) {
            String exp = node.get("explanation").asText().trim();
            if (StringUtils.hasText(exp)) explanation = exp;
        } else if (node.hasNonNull("rationale")) {
            String exp = node.get("rationale").asText().trim();
            if (StringUtils.hasText(exp)) explanation = exp;
        }

        // 5. Difficulty & Marks
        String difficulty = "INTERMEDIATE";
        if (node.hasNonNull("difficulty")) {
            difficulty = node.get("difficulty").asText().trim().toUpperCase();
        }

        int marks = 1;
        if (node.hasNonNull("marks") && node.get("marks").isInt()) {
            marks = Math.max(1, node.get("marks").asInt());
        }

        return GeneratedQuizQuestionDto.builder()
                .questionText(qText)
                .optionA(optA)
                .optionB(optB)
                .optionC(optC)
                .optionD(optD)
                .correctAnswer(finalKey)
                .explanation(explanation)
                .difficulty(difficulty)
                .marks(marks)
                .build();
    }
}
