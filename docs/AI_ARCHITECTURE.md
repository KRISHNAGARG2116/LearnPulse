# LearnPulse AI LMS — AI Subsystem Architecture & RAG Specifications

> **Framework:** Spring AI 0.8.1 / Ollama Runtime  
> **LLM Model (Text & Assessment):** `qwen2.5-coder:0.5b`  
> **Embedding Model:** `nomic-embed-text:latest` (768 dimensions)  
> **Vector Engine:** PostgreSQL `pgvector` with HNSW Cosine Index  
> **Operational Status:** Production-Ready & Telemetry-Monitored  

---

## 1. AI System Overview & Pipeline Flow

The LearnPulse AI LMS incorporates a self-hosted, privacy-first artificial intelligence subsystem. All inference and vector operations run locally through Dockerized Ollama containers, eliminating third-party API dependencies, recurring token costs, and data leakage concerns.

```mermaid
sequenceDiagram
    autonumber
    actor Teacher as Faculty / Student
    participant Controller as REST Controller
    participant Extraction as Text Extraction (Tika)
    participant Chunking as DocumentChunkingService
    participant Embedding as DocumentEmbeddingService
    participant PgVector as PostgreSQL pgvector Store
    participant Ollama as Ollama Runtime
    participant Parser as StructuredAiOutputParser

    Note over Teacher,PgVector: Phase 1: Document Ingestion Pipeline
    Teacher->>Controller: Upload Document (PDF/DOCX/TXT)
    Controller->>Extraction: Extract raw text content
    Extraction-->>Controller: Extracted text
    Controller->>Chunking: Split text (800 tokens, 100 overlap)
    Chunking-->>Controller: List of Document chunks with metadata
    Controller->>Embedding: Generate vector embeddings
    Embedding->>Ollama: POST /api/embeddings (nomic-embed-text)
    Ollama-->>Embedding: 768-dimensional dense vector
    Embedding-->>Controller: Embedded chunks
    Controller->>PgVector: Insert vectors into vector_store (HNSW index)
    Controller-->>Teacher: HTTP 201 Document Processed & Indexed

    Note over Teacher,Parser: Phase 2: Retrieval-Augmented Generation (RAG)
    Teacher->>Controller: POST /api/ai/ask-document { documentId, question }
    Controller->>Embedding: Embed user question
    Embedding->>Ollama: Generate query vector
    Ollama-->>Embedding: Query vector
    Embedding->>PgVector: Cosine similarity search (topK=4, threshold=0.5)
    PgVector-->>Controller: Top relevant chunks
    Controller->>Ollama: Generate answer with grounded context (qwen2.5-coder)
    Ollama-->>Controller: Generated answer text
    Controller->>Parser: Validate and format response
    Controller-->>Teacher: HTTP 200 { answer, grounded: true, sourceChunks: 2 }
```

---

## 2. Document Ingestion, Chunking & Embedding Pipeline

### 2.1 Supported Document Formats & Text Extraction
Document upload is handled by `TeacherDocumentUploadController` and `DocumentService`:
* **Supported Formats:** PDF (`application/pdf`), Microsoft Word (`application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`), and Plain Text (`text/plain`).
* **Extraction Engine:** Apache Tika 2.9.2 and Apache PDFBox 2.0.30 (`DocumentTextExtractionService`).
* **Binary Persistence:** Files are stored under the container's mounted `/app/uploads` volume using UUID-prefixed file names to avoid directory collisions.

### 2.2 Semantic Chunking Strategy (`DocumentChunkingService`)
Raw document text is segmented using Spring AI's `TokenTextSplitter`:
* **Chunk Size (`rag.chunk-size`):** 800 tokens. This sizing ensures sufficient context for complex academic concepts while remaining within the prompt context window.
* **Chunk Overlap (`rag.chunk-overlap`):** 100 tokens. Overlap prevents information truncation across adjacent sentence boundaries.
* **Minimum Chunk Size (`rag.min-chunk-size`):** 20 tokens. Discards empty fragments or trivial headers.
* **Metadata Attachment:** Every generated chunk retains a metadata map:
  ```json
  {
    "documentId": "4cc93a1b-01ca-42c3-9df3-7e9231806b9b",
    "subjectId": "0ccf20af-660f-42c6-bad9-16e24f5fae05",
    "chapterId": "bf78edc0-8a4c-4c35-a5c5-e546a2585572",
    "chunkIndex": 0,
    "totalChunks": 12,
    "originalFileName": "lecture_notes.pdf"
  }
  ```

### 2.3 Vector Embedding & Storage (`DocumentEmbeddingService` & `PgVectorStore`)
* **Embedding Model:** `nomic-embed-text:latest`
* **Output Dimensions:** Exactly 768 dimensions (validated on each embedding call).
* **Storage:** PostgreSQL `vector_store` table configured through `PgVectorStoreConfig`:
  * Index Type: **HNSW** (Hierarchical Navigable Small World).
  * Distance Metric: **Cosine Distance** (`vector_cosine_ops`).

---

## 3. Retrieval-Augmented Generation (RAG) & Grounding

The RAG pipeline (`DocumentRagService`) ensures student queries are answered with strict factual accuracy based on uploaded course materials.

### 3.1 Retrieval Parameters
* **Top-K Chunks (`rag.top-k`):** 4 nearest neighbor chunks.
* **Similarity Threshold (`rag.similarity-threshold`):** 0.5 minimum cosine similarity score.
* **Document Filtering:** Enforces exact matching on `documentId` so search results never blend across unrelated course documents.

### 3.2 Context Grounding & Hallucination Prevention
The prompt assembly in `PromptManager.buildRagPrompt` enforces strict grounding:
* **System Prompt:**
  ```text
  You are a precise educational AI assistant for the LearnPulse learning platform.
  Answer the student's question using ONLY the provided document context below.

  Strict Guidelines:
  1. Base your answer strictly on the facts present in the provided Document Context.
  2. Do not invent, extrapolate, or use outside knowledge that is not directly supported by the context.
  3. Keep your explanation clear, educational, concise, and well-structured.
  4. If the provided context does not contain sufficient information to answer the question, state clearly: "The requested information could not be found in the provided document."
  ```
* **No-Context Handling:** When vector retrieval finds zero matching chunks above the similarity threshold, the system immediately returns the controlled fallback response:  
  `"The requested information could not be found in the provided document."`

---

## 4. Specialized AI Capabilities & Prompt Specifications

All prompt templates are centrally managed in `com.learnpulse.backend.ai.PromptManager`.

### 4.1 Academic AI Tutor (`AiLlmService`)
* **Purpose:** Multi-turn conversational tutor for interactive student guidance.
* **Multi-Turn Context:** Retrieves the previous 10 message exchanges from `ai_chat_history`, assembling an alternating series of `UserMessage` and `AssistantMessage` objects.
* **Tone:** Socratic, patient, encouraging, step-by-step reasoning.

### 4.2 Automated AI Quiz Generation (`AiQuizGenerationService`)
* **Purpose:** Generates multiple-choice assessments (MCQs) directly from uploaded documents or chapter text.
* **Strict Schema Enforcement:**
  * Exactly 4 distinct options (`optionA`, `optionB`, `optionC`, `optionD`).
  * Exactly 1 correct answer letter (`correctAnswer: "A" | "B" | "C" | "D"`).
  * Educational explanation grounded in the text.
  * Target difficulty: `BEGINNER`, `INTERMEDIATE`, or `ADVANCED`.

### 4.3 Static Code Analysis & Explainer (`CodeExplanationService`)
* **Security Guard:** To prevent prompt injection through submitted source code, user inputs are strictly wrapped within security delimiters:
  ```text
  [SOURCE CODE BOUNDARY START]
  <untrusted user code>
  [SOURCE CODE BOUNDARY END]
  ```
  The LLM is explicitly instructed to treat content inside the boundaries strictly as static data text.
* **Output:** JSON schema containing `purpose`, `stepByStepLogic`, `variables`, `methods`, `controlFlow`, `algorithm`, `timeComplexity`, and `spaceComplexity`.

### 4.4 Constrained Daily Study Planner (`StudyPlanService`)
* **Purpose:** Generates exam preparation schedules based on days remaining and available study hours.
* **Hard Constraint Enforcement:** For every single date in the schedule, the sum of allocated task hours must not exceed the student's specified `availableHoursPerDay`. The service performs post-generation validation and rejects schedules that violate this limit.

### 4.5 Document Summarization & Flashcard Generation
* **Summarization (`DocumentSummarizationService`):** Generates structured summaries with bulleted key takeaways and concept keywords.
* **Flashcards (`FlashcardGenerationService`):** Generates question-and-answer pairs formatted for active recall study sessions.

---

## 5. Output Parsing, Resilience & Fallback

### 5.1 Lenient Structured Output Parser (`StructuredAiOutputParser`)
Small local LLMs occasionally wrap JSON in markdown code blocks (` ```json ... ``` `) or include minor formatting quirks. The parser ensures high reliability through:
1. **Markdown Fence Stripping:** Regex-based extraction of JSON blocks from raw LLM output.
2. **Lenient Jackson Configuration:**
   * `JsonReadFeature.ALLOW_UNESCAPED_CONTROL_CHARS`: Enabled.
   * `JsonReadFeature.ALLOW_TRAILING_COMMA`: Enabled.
   * `JsonParser.Feature.ALLOW_SINGLE_QUOTES`: Enabled.
   * `JsonParser.Feature.ALLOW_COMMENTS`: Enabled.
   * `DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES`: Disabled.
3. **Jakarta Bean Validation:** Validates `@NotNull`, `@NotBlank`, `@Size`, and `@Min` annotations on parsed DTOs.

### 5.2 Offline Fallback & Timeouts
* **Timeouts (`application.yml`):**
  * `OLLAMA_CONNECT_TIMEOUT_MS`: 15,000 ms (15 seconds).
  * `OLLAMA_READ_TIMEOUT_MS`: 360,000 ms (6 minutes) to accommodate long generation runs on CPU hardware.
* **Controlled Fallback Message:** When the Ollama container is offline or an unrecoverable connection timeout occurs, the service returns:  
  `"The AI tutor service is currently offline or unreachable. Please verify that the local Ollama service and Qwen model are running, then try again."`

---

## 6. AI Telemetry & Observability (`AiTelemetryService`)

Every AI operation records detailed telemetry in `ai_telemetry_records`:
* **Operation Tracking:** Unique UUID per request, feature name (`AI_TUTOR`, `RAG_QUERY`, `QUIZ_GENERATION`, etc.), provider (`Ollama`), and model name.
* **Performance Metrics:** Exact execution latency in milliseconds (`execution_latency_ms`), start time, and completion time.
* **Token Metrics:** Prompt tokens, completion tokens, and total tokens.
* **Cost Accounting:** Displays estimated cost ($0.00 for self-hosted local models) and provenance (`MEASURED` or `ESTIMATED`).
* **Admin Dashboard Integration:** Surfaced to system administrators via `/api/admin/analytics/ai-telemetry` and `/api/admin/analytics/ai-usage`.
