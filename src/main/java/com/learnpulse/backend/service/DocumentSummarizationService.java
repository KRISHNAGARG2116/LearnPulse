package com.learnpulse.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnpulse.backend.ai.PromptManager;
import com.learnpulse.backend.config.AiLimitsConstants;
import com.learnpulse.backend.dto.SavedSummaryDTO;
import com.learnpulse.backend.dto.SummarizeRequest;
import com.learnpulse.backend.dto.SummaryResponse;
import com.learnpulse.backend.entity.AiChatHistory;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.exception.ApiException;
import com.learnpulse.backend.repository.AiChatHistoryRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.ChatClient;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.ollama.api.OllamaOptions;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
public class DocumentSummarizationService {

    private final ChatClient chatClient;
    private final PromptManager promptManager;
    private final AiTelemetryService aiTelemetryService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private AiChatHistoryRepository chatHistoryRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setChatHistoryRepository(AiChatHistoryRepository chatHistoryRepository) {
        this.chatHistoryRepository = chatHistoryRepository;
    }

    @org.springframework.beans.factory.annotation.Autowired
    public DocumentSummarizationService(ChatClient chatClient,
                                       PromptManager promptManager,
                                       @org.springframework.beans.factory.annotation.Autowired(required = false) AiTelemetryService aiTelemetryService) {
        this.chatClient = chatClient;
        this.promptManager = promptManager;
        this.aiTelemetryService = aiTelemetryService;
    }

    public DocumentSummarizationService(ChatClient chatClient,
                                       PromptManager promptManager) {
        this(chatClient, promptManager, null);
    }

    public SummaryResponse summarizeDocument(User currentUser, SummarizeRequest request) {
        if (currentUser == null) {
            throw new ApiException("Authentication required to summarize documents.", HttpStatus.UNAUTHORIZED);
        }

        if (request == null || !StringUtils.hasText(request.getContent())) {
            throw new ApiException("Document content is required and cannot be empty or blank.", HttpStatus.BAD_REQUEST);
        }

        String content = request.getContent().trim();
        if (content.length() > AiLimitsConstants.MAX_SUMMARIZE_CHARS) {
            throw new ApiException("Document content exceeds maximum allowed length of " + AiLimitsConstants.MAX_SUMMARIZE_CHARS + " characters.", HttpStatus.BAD_REQUEST);
        }

        content = prepareRepresentativeContent(content, 2800);

        log.info("Student {} summarizing document content (length: {} chars)", currentUser.getEmail(), content.length());

        Prompt rawPrompt = promptManager.buildSummarizationPrompt(content);
        Prompt prompt = new Prompt(
                rawPrompt.getInstructions(),
                OllamaOptions.create()
                        .withTemperature(0.3f)
                        .withNumPredict(450)
                        .withNumCtx(3072)
        );
        String rawOutput;
        Instant startTime = Instant.now();
        try {
            org.springframework.ai.chat.ChatResponse response = chatClient.call(prompt);
            rawOutput = (response != null && response.getResult() != null && response.getResult().getOutput() != null)
                    ? response.getResult().getOutput().getContent()
                    : null;
            int promptTokens;
            int compTokens;
            String provenance;
            if (response != null && response.getMetadata() != null && response.getMetadata().getUsage() != null
                    && response.getMetadata().getUsage().getPromptTokens() != null && response.getMetadata().getUsage().getPromptTokens() > 0) {
                promptTokens = response.getMetadata().getUsage().getPromptTokens().intValue();
                compTokens = response.getMetadata().getUsage().getGenerationTokens() != null ? response.getMetadata().getUsage().getGenerationTokens().intValue() : 0;
                provenance = "PROVIDER_REPORTED";
            } else {
                promptTokens = Math.max(1, content.length() / 4);
                compTokens = (rawOutput != null) ? Math.max(1, rawOutput.length() / 4) : 0;
                provenance = "LOCAL_ESTIMATION";
            }
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("SUMMARIZATION", "qwen2.5-coder:7b", currentUser, startTime, Instant.now(), "SUCCESS", promptTokens, compTokens, provenance, null);
            }
        } catch (Exception ex) {
            log.error("Ollama/ChatClient invocation failed for document summarization: {}", ex.getMessage(), ex);
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("SUMMARIZATION", "qwen2.5-coder:7b", currentUser, startTime, Instant.now(), "FAILED", Math.max(1, content.length() / 4), 0, "LOCAL_ESTIMATION", ex.getMessage());
            }
            throw new ApiException("The AI summarization service is currently offline or unreachable. Please try again later.", HttpStatus.SERVICE_UNAVAILABLE);
        }

        SummaryResponse summaryResponse = parseMarkdownSummary(rawOutput);
        persistSummary(currentUser, request, summaryResponse);
        return summaryResponse;
    }

    private SummaryResponse parseMarkdownSummary(String rawOutput) {
        if (!StringUtils.hasText(rawOutput)) {
            throw new ApiException("AI model returned an empty summary. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        String text = rawOutput.trim();
        List<String> keywords = new ArrayList<>();
        List<String> takeaways = new ArrayList<>();
        StringBuilder bodyBuilder = new StringBuilder();

        boolean inTakeaways = false;
        boolean inKeywords = false;
        for (String line : text.split("\n")) {
            String trimmed = line.trim();
            String lowerNoMd = trimmed.replaceAll("[*`#]", "").trim().toLowerCase();
            if (lowerNoMd.startsWith("keywords:")) {
                String kwPart = trimmed.replaceFirst("(?i)^[*`#\\s]*keywords\\s*:\\s*[*`]*", "").trim();
                for (String kw : kwPart.split(",")) {
                    String cleanKw = kw.replaceAll("^[\\-*`\"'\\s]+|[\\-*`\"'.\\s]+$", "").trim();
                    if (StringUtils.hasText(cleanKw)) {
                        keywords.add(cleanKw);
                    }
                }
                inTakeaways = false;
                inKeywords = true;
                continue;
            }
            if (trimmed.matches("^#{1,3}\\s+Keywords.*")) {
                inKeywords = true;
                inTakeaways = false;
                continue;
            }
            if (trimmed.matches("^#{1,3}\\s+Key Takeaways.*")) {
                inTakeaways = true;
                inKeywords = false;
                continue;
            }
            if (trimmed.matches("^#{1,3}\\s+.*")) {
                inTakeaways = false;
                inKeywords = false;
            }
            if (inKeywords && (trimmed.startsWith("- ") || trimmed.startsWith("* "))) {
                String kw = trimmed.substring(2).replaceAll("[*`]", "").trim();
                if (StringUtils.hasText(kw)) {
                    keywords.add(kw);
                }
                continue;
            }
            if (inTakeaways && (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.matches("^\\d+\\.\\s+.*"))) {
                String item = trimmed.replaceFirst("^([-*]|\\d+\\.)\\s+", "").trim();
                if (StringUtils.hasText(item)) {
                    takeaways.add(item);
                }
                continue;
            }
            bodyBuilder.append(line).append("\n");
        }

        String summaryBody = bodyBuilder.toString().trim();
        if (!StringUtils.hasText(summaryBody)) {
            summaryBody = text;
        }
        if (takeaways.isEmpty()) {
            for (String line : summaryBody.split("\n")) {
                String t = line.trim();
                if (t.startsWith("- ") || t.startsWith("* ")) {
                    takeaways.add(t.substring(2).trim());
                    if (takeaways.size() >= 5) break;
                }
            }
        }
        if (takeaways.isEmpty()) {
            takeaways.add("Review the Overview and Key Topics Explained sections above for core concepts and examples.");
        }
        if (keywords.isEmpty()) {
            keywords.addAll(deriveKeywordsFromSummary(summaryBody, takeaways));
        }

        return SummaryResponse.builder()
                .summary(summaryBody)
                .keyTakeaways(takeaways)
                .keywords(keywords)
                .build();
    }

    public List<SavedSummaryDTO> getSavedSummaries(User currentUser, UUID documentId, UUID chapterId) {
        if (currentUser == null || currentUser.getId() == null) {
            throw new ApiException("Authentication required to retrieve saved summaries.", HttpStatus.UNAUTHORIZED);
        }
        if (chatHistoryRepository == null) {
            return Collections.emptyList();
        }
        List<AiChatHistory> records = chatHistoryRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId());
        if (records == null || records.isEmpty()) {
            return Collections.emptyList();
        }
        List<SavedSummaryDTO> result = new ArrayList<>();
        for (AiChatHistory record : records) {
            String convId = record.getConversationId();
            if (convId == null || !convId.startsWith("summary:")) {
                continue;
            }
            String docId = extractTag(convId, "doc:");
            String chapId = extractTag(convId, "chap:");
            if (documentId != null && !documentId.toString().equals(docId)) {
                continue;
            }
            if (chapterId != null && !chapterId.toString().equals(chapId)) {
                continue;
            }
            try {
                SummaryResponse parsed = objectMapper.readValue(record.getAiResponse(), SummaryResponse.class);
                List<String> kws = parsed.getKeywords() == null
                        ? new ArrayList<>()
                        : parsed.getKeywords().stream()
                                .filter(k -> StringUtils.hasText(k) && !"Study Summary".equalsIgnoreCase(k.trim()))
                                .toList();
                if (kws.isEmpty()) {
                    kws = deriveKeywordsFromSummary(
                            parsed.getSummary() != null ? parsed.getSummary() : "",
                            parsed.getKeyTakeaways() != null ? parsed.getKeyTakeaways() : List.of());
                }
                result.add(SavedSummaryDTO.builder()
                        .id(record.getId())
                        .documentId(docId)
                        .chapterId(chapId)
                        .title(record.getUserMessage())
                        .summary(parsed.getSummary())
                        .keyTakeaways(parsed.getKeyTakeaways())
                        .keywords(kws)
                        .createdAt(record.getCreatedAt())
                        .build());
            } catch (Exception parseEx) {
                log.warn("Skipping malformed saved summary record {}: {}", record.getId(), parseEx.getMessage());
            }
        }
        return result;
    }

    private void persistSummary(User currentUser, SummarizeRequest request, SummaryResponse summaryResponse) {
        if (chatHistoryRepository == null || currentUser.getId() == null || summaryResponse == null) {
            return;
        }
        try {
            StringBuilder convId = new StringBuilder("summary:");
            if (request.getDocumentId() != null) {
                convId.append("doc:").append(request.getDocumentId());
            }
            if (request.getChapterId() != null) {
                if (request.getDocumentId() != null) {
                    convId.append("|");
                }
                convId.append("chap:").append(request.getChapterId());
            }
            if (request.getDocumentId() == null && request.getChapterId() == null) {
                convId.append("general");
            }
            String title = StringUtils.hasText(request.getTitle()) ? request.getTitle().trim() : "Document Summary";
            String payloadJson = objectMapper.writeValueAsString(summaryResponse);

            AiChatHistory entity = AiChatHistory.builder()
                    .user(currentUser)
                    .conversationId(convId.toString())
                    .userMessage(title)
                    .aiResponse(payloadJson)
                    .createdAt(Instant.now())
                    .build();
            chatHistoryRepository.save(entity);
        } catch (Exception ex) {
            log.warn("Failed to persist document summary for user {}: {}", currentUser.getEmail(), ex.getMessage());
        }
    }

    private String prepareRepresentativeContent(String content, int maxChars) {
        if (content.length() <= maxChars) {
            return content;
        }
        int windows = 4;
        int sliceLen = Math.max(300, (maxChars - 80) / windows);
        int maxStart = content.length() - sliceLen;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < windows; i++) {
            int start = (int) Math.round((double) i * maxStart / (windows - 1));
            int end = Math.min(content.length(), start + sliceLen);
            if (i > 0) {
                sb.append("\n\n[...section ").append(i + 1).append("...]\n\n");
            }
            sb.append(content, start, end);
        }
        return sb.toString().trim();
    }

    private List<String> deriveKeywordsFromSummary(String summaryBody, List<String> takeaways) {
        java.util.Set<String> stopWords = java.util.Set.of(
                "overview", "conclusion", "summary", "study", "guide", "document", "section",
                "topics", "topic", "explained", "takeaways", "important", "example", "examples",
                "about", "these", "those", "their", "there", "which", "where", "while", "using",
                "allows", "allow", "between", "through", "within", "other", "such", "into", "from",
                "with", "that", "this", "have", "been", "will", "would", "could", "should", "also"
        );
        java.util.Map<String, Integer> freq = new java.util.LinkedHashMap<>();
        String combined = summaryBody + " " + String.join(" ", takeaways);
        for (String raw : combined.split("[^A-Za-z0-9+]+")) {
            if (raw.length() < 4) continue;
            String lower = raw.toLowerCase();
            if (stopWords.contains(lower)) continue;
            String normalized = Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
            freq.merge(normalized, 1, Integer::sum);
        }
        List<String> derived = freq.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .limit(5)
                .map(java.util.Map.Entry::getKey)
                .toList();
        return derived.isEmpty() ? List.of("Core Concepts") : derived;
    }

    private String extractTag(String convId, String prefix) {
        String body = convId.substring("summary:".length());
        for (String part : body.split("\\|")) {
            if (part.startsWith(prefix)) {
                return part.substring(prefix.length());
            }
        }
        return null;
    }
}
