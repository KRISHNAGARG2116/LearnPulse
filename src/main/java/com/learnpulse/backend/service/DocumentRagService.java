package com.learnpulse.backend.service;

import com.learnpulse.backend.ai.PromptManager;
import com.learnpulse.backend.dto.AiChatHistoryDTO;
import com.learnpulse.backend.dto.DocumentRagRequest;
import com.learnpulse.backend.dto.DocumentRagResponse;
import com.learnpulse.backend.dto.RagSourceDTO;
import com.learnpulse.backend.entity.AiChatHistory;
import com.learnpulse.backend.entity.UploadedDocument;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.exception.ApiException;
import com.learnpulse.backend.exception.ResourceNotFoundException;
import com.learnpulse.backend.repository.AiChatHistoryRepository;
import com.learnpulse.backend.repository.UploadedDocumentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.ChatClient;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.ollama.api.OllamaOptions;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@Slf4j
public class DocumentRagService {

    public static final String NO_CONTEXT_FOUND_RESPONSE = "The requested information could not be found in the selected document.";
    public static final String LLM_FALLBACK_RESPONSE = "The AI service is currently unavailable or offline. Please try again shortly.";

    private final UploadedDocumentRepository documentRepository;
    private final DocumentChunkingService chunkingService;
    private final VectorStore vectorStore;
    private final DocumentRetrievalService retrievalService;
    private final PromptManager promptManager;
    private final ChatClient chatClient;
    private final AiTelemetryService aiTelemetryService;
    private AiChatHistoryRepository chatHistoryRepository;
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setChatHistoryRepository(AiChatHistoryRepository chatHistoryRepository) {
        this.chatHistoryRepository = chatHistoryRepository;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setJdbcTemplate(org.springframework.jdbc.core.JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final Set<UUID> indexedDocumentCache = ConcurrentHashMap.newKeySet();

    @org.springframework.beans.factory.annotation.Autowired
    public DocumentRagService(UploadedDocumentRepository documentRepository,
                              DocumentChunkingService chunkingService,
                              VectorStore vectorStore,
                              DocumentRetrievalService retrievalService,
                              PromptManager promptManager,
                              ChatClient chatClient,
                              @org.springframework.beans.factory.annotation.Autowired(required = false) AiTelemetryService aiTelemetryService) {
        this.documentRepository = documentRepository;
        this.chunkingService = chunkingService;
        this.vectorStore = vectorStore;
        this.retrievalService = retrievalService;
        this.promptManager = promptManager;
        this.chatClient = chatClient;
        this.aiTelemetryService = aiTelemetryService;
    }

    public DocumentRagService(UploadedDocumentRepository documentRepository,
                              DocumentChunkingService chunkingService,
                              VectorStore vectorStore,
                              DocumentRetrievalService retrievalService,
                              PromptManager promptManager,
                              ChatClient chatClient) {
        this(documentRepository, chunkingService, vectorStore, retrievalService, promptManager, chatClient, null);
    }

    public DocumentRagResponse askDocument(User studentUser, DocumentRagRequest request) {
        if (studentUser == null) {
            throw new ApiException("Authentication required to ask document questions", HttpStatus.UNAUTHORIZED);
        }

        if (request == null || request.getDocumentId() == null) {
            throw new ApiException("Document ID is required", HttpStatus.BAD_REQUEST);
        }

        String question = request.getQuestion();
        if (!StringUtils.hasText(question)) {
            throw new ApiException("Question cannot be empty or whitespace", HttpStatus.BAD_REQUEST);
        }

        UUID documentId = request.getDocumentId();

        // 1. Validate Document Existence and Authorization
        UploadedDocument document = documentRepository.findByIdAndActiveTrue(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with ID: " + documentId));

        log.info("Student {} ({}) querying document '{}' (ID: {}) with question: '{}'",
                studentUser.getEmail(), studentUser.getRole(), document.getOriginalFileName(), documentId, question);

        // 2. Ensure Document is Indexed into PgVectorStore (Idempotent Ingestion)
        ensureDocumentIndexed(document);

        // 3. Perform Vector Similarity Retrieval (limit to top 2 focused chunks for fast grounded inference)
        List<Document> retrievedChunks = retrievalService.retrieveRelevantChunks(
                question,
                documentId,
                Math.min(retrievalService.getDefaultTopK(), 2),
                retrievalService.getDefaultSimilarityThreshold()
        );

        // 4. Handle No-Context / Below-Threshold Scenario (NO CONTEXT -> NO FAKE ANSWER)
        if (CollectionUtils.isEmpty(retrievedChunks)) {
            log.info("No relevant context found for question '{}' on document ID {}", question, documentId);
            persistRagHistory(studentUser, documentId, question, NO_CONTEXT_FOUND_RESPONSE);
            return DocumentRagResponse.builder()
                    .documentId(documentId)
                    .question(question)
                    .answer(NO_CONTEXT_FOUND_RESPONSE)
                    .sources(Collections.emptyList())
                    .fallback(false)
                    .timestamp(Instant.now())
                    .build();
        }

        // 5. Construct Grounded RAG Context & Bounded Prompt
        String combinedContextText = buildCombinedContextText(retrievedChunks);
        Prompt rawRagPrompt = promptManager.buildRagPrompt(combinedContextText, question);
        Prompt ragPrompt = new Prompt(
                rawRagPrompt.getInstructions(),
                OllamaOptions.create()
                        .withTemperature(0.2f)
                        .withNumPredict(110)
                        .withNumCtx(1536)
        );

        // 6. Execute LLM Call using Existing Qwen ChatClient
        String aiAnswer;
        boolean fallback = false;
        Instant startTime = Instant.now();
        try {
            log.info("Dispatching RAG prompt with {} retrieved chunks to ChatClient/Ollama", retrievedChunks.size());
            org.springframework.ai.chat.ChatResponse chatResponse = chatClient.call(ragPrompt);
            aiAnswer = (chatResponse != null && chatResponse.getResult() != null && chatResponse.getResult().getOutput() != null)
                    ? chatResponse.getResult().getOutput().getContent()
                    : null;

            if (!StringUtils.hasText(aiAnswer)) {
                aiAnswer = NO_CONTEXT_FOUND_RESPONSE;
            }
            int promptTokens;
            int compTokens;
            String provenance;
            if (chatResponse != null && chatResponse.getMetadata() != null && chatResponse.getMetadata().getUsage() != null
                    && chatResponse.getMetadata().getUsage().getPromptTokens() != null && chatResponse.getMetadata().getUsage().getPromptTokens() > 0) {
                promptTokens = chatResponse.getMetadata().getUsage().getPromptTokens().intValue();
                compTokens = chatResponse.getMetadata().getUsage().getGenerationTokens() != null ? chatResponse.getMetadata().getUsage().getGenerationTokens().intValue() : 0;
                provenance = "PROVIDER_REPORTED";
            } else {
                promptTokens = Math.max(1, (combinedContextText.length() + question.length()) / 4);
                compTokens = Math.max(1, aiAnswer.length() / 4);
                provenance = "LOCAL_ESTIMATION";
            }
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("RAG_DOCUMENT_QA", "qwen2.5-coder:7b", studentUser, startTime, Instant.now(), "SUCCESS", promptTokens, compTokens, provenance, null);
            }
        } catch (Exception ex) {
            log.error("LLM execution failed during RAG request for document ID {}: {}", documentId, ex.getMessage(), ex);
            aiAnswer = LLM_FALLBACK_RESPONSE;
            fallback = true;
            int promptTokens = Math.max(1, (combinedContextText.length() + question.length()) / 4);
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("RAG_DOCUMENT_QA", "qwen2.5-coder:7b", studentUser, startTime, Instant.now(), "FALLBACK", promptTokens, 0, "LOCAL_ESTIMATION", ex.getMessage());
            }
        }

        // 7. Map Source Metadata & Persist Q&A History
        List<RagSourceDTO> sources = mapToSourceDTOs(retrievedChunks);

        if (!fallback) {
            persistRagHistory(studentUser, documentId, question, aiAnswer);
        }

        return DocumentRagResponse.builder()
                .documentId(documentId)
                .question(question)
                .answer(aiAnswer)
                .sources(sources)
                .fallback(fallback)
                .timestamp(Instant.now())
                .build();
    }

    private void persistRagHistory(User studentUser, UUID documentId, String question, String answer) {
        if (chatHistoryRepository == null || studentUser == null || studentUser.getId() == null) {
            return;
        }
        try {
            AiChatHistory ragRecord = AiChatHistory.builder()
                    .user(studentUser)
                    .conversationId("rag:" + documentId)
                    .userMessage(question)
                    .aiResponse(answer)
                    .createdAt(Instant.now())
                    .build();
            chatHistoryRepository.save(ragRecord);
        } catch (Exception dbEx) {
            log.warn("Failed to persist RAG Q&A history for document {}: {}", documentId, dbEx.getMessage());
        }
    }

    public List<AiChatHistoryDTO> getDocumentQaHistory(User studentUser, UUID documentId) {
        if (studentUser == null || studentUser.getId() == null) {
            throw new ApiException("Authentication required to retrieve document Q&A history", HttpStatus.UNAUTHORIZED);
        }
        if (documentId == null || chatHistoryRepository == null) {
            return Collections.emptyList();
        }
        List<AiChatHistory> records = chatHistoryRepository.findByUserIdAndConversationIdOrderByCreatedAtAsc(
                studentUser.getId(), "rag:" + documentId);
        if (records == null || records.isEmpty()) {
            return Collections.emptyList();
        }
        List<AiChatHistoryDTO> dtos = new ArrayList<>();
        for (AiChatHistory h : records) {
            dtos.add(AiChatHistoryDTO.builder()
                    .id(h.getId())
                    .conversationId(h.getConversationId())
                    .userMessage(h.getUserMessage())
                    .aiResponse(h.getAiResponse())
                    .createdAt(h.getCreatedAt())
                    .build());
        }
        Collections.reverse(dtos);
        return dtos;
    }

    public synchronized void ensureDocumentIndexed(UploadedDocument document) {
        if (document == null || document.getId() == null) {
            return;
        }

        UUID docId = document.getId();
        if (indexedDocumentCache.contains(docId)) {
            return;
        }

        if (jdbcTemplate != null) {
            try {
                Integer chunkCount = jdbcTemplate.queryForObject(
                        "SELECT count(*) FROM vector_store WHERE metadata->>'documentId' = ?",
                        Integer.class,
                        docId.toString()
                );
                if (chunkCount != null && chunkCount > 0) {
                    if (chunkCount == 1) {
                        Integer maxLen = jdbcTemplate.queryForObject(
                                "SELECT COALESCE(max(length(content)), 0) FROM vector_store WHERE metadata->>'documentId' = ?",
                                Integer.class,
                                docId.toString()
                        );
                        if (maxLen != null && maxLen > 1200) {
                            log.info("Re-indexing document ID {} ('{}') to replace coarse single-chunk vector", docId, document.getOriginalFileName());
                            jdbcTemplate.update("DELETE FROM vector_store WHERE metadata->>'documentId' = ?", docId.toString());
                        } else {
                            log.info("Document ID {} is already indexed in PgVectorStore ({} chunk)", docId, chunkCount);
                            indexedDocumentCache.add(docId);
                            return;
                        }
                    } else {
                        log.info("Document ID {} is already indexed in PgVectorStore ({} chunks)", docId, chunkCount);
                        indexedDocumentCache.add(docId);
                        return;
                    }
                }
            } catch (Exception dbEx) {
                log.warn("Fast vector_store index check failed for {}, falling back to similarity check: {}", docId, dbEx.getMessage());
            }
        } else {
            List<Document> existingVectorStoreChunks = retrievalService.retrieveRelevantChunks("test search", docId, 2, 0.0);
            if (!CollectionUtils.isEmpty(existingVectorStoreChunks)) {
                boolean staleCoarseChunk = existingVectorStoreChunks.size() == 1
                        && existingVectorStoreChunks.get(0).getContent() != null
                        && existingVectorStoreChunks.get(0).getContent().length() > 1200;
                if (!staleCoarseChunk) {
                    log.info("Document ID {} is already indexed in PgVectorStore", docId);
                    indexedDocumentCache.add(docId);
                    return;
                }
                log.info("Re-indexing document ID {} ('{}') to replace coarse single-chunk vector", docId, document.getOriginalFileName());
                try {
                    vectorStore.delete(List.of(existingVectorStoreChunks.get(0).getId()));
                } catch (Exception delEx) {
                    log.warn("Could not delete stale vector chunk for document {}: {}", docId, delEx.getMessage());
                }
            }
        }

        log.info("Indexing document ID {} ('{}') into PgVectorStore...", docId, document.getOriginalFileName());
        List<Document> chunks = chunkingService.chunkDocument(document);

        if (!CollectionUtils.isEmpty(chunks)) {
            vectorStore.add(chunks);
            log.info("Successfully stored {} vector chunks for document ID {} in PgVectorStore", chunks.size(), docId);
        } else {
            log.warn("No valid chunks produced for document ID {}", docId);
        }

        indexedDocumentCache.add(docId);
    }

    private String buildCombinedContextText(List<Document> chunks) {
        StringBuilder sb = new StringBuilder();
        int chunkNum = 1;

        for (Document chunk : chunks) {
            sb.append("--- [Chunk ").append(chunkNum).append("] ---\n");
            sb.append(chunk.getContent()).append("\n\n");
            chunkNum++;
        }

        return sb.toString().trim();
    }

    private List<RagSourceDTO> mapToSourceDTOs(List<Document> chunks) {
        if (CollectionUtils.isEmpty(chunks)) {
            return Collections.emptyList();
        }

        return chunks.stream().map(chunk -> {
            Map<String, Object> meta = chunk.getMetadata();
            UUID docId = null;
            if (meta.containsKey("documentId")) {
                try {
                    docId = UUID.fromString(meta.get("documentId").toString());
                } catch (Exception ignored) {}
            }

            Integer chunkIdx = null;
            if (meta.containsKey("chunkIndex")) {
                try {
                    chunkIdx = Integer.parseInt(meta.get("chunkIndex").toString());
                } catch (Exception ignored) {}
            }

            String fileName = meta.getOrDefault("fileName", meta.getOrDefault("source", "")).toString();
            String subjectName = meta.getOrDefault("subjectName", "").toString();
            String chapterTitle = meta.getOrDefault("chapterTitle", "").toString();
            Double score = null;
            if (meta.containsKey("distance")) {
                try {
                    score = Double.parseDouble(meta.get("distance").toString());
                } catch (Exception ignored) {}
            }

            return RagSourceDTO.builder()
                    .documentId(docId)
                    .chunkIndex(chunkIdx)
                    .fileName(fileName)
                    .subjectName(subjectName)
                    .chapterTitle(chapterTitle)
                    .similarityScore(score)
                    .build();
        }).collect(Collectors.toList());
    }
}
