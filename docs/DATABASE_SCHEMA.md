# LearnPulse AI LMS — Database Schema & Data Architecture

> **Database Engine:** PostgreSQL 16  
> **Extension:** `pgvector` (0.7.0+)  
> **Vector Dimension:** 768 dimensions  
> **Default Database Name:** `learning_assistant_db`  
> **Isolated Test Database:** `learning_assistant_test_db`  

---

## 1. Relational Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : "has one"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests"
    USERS ||--o{ TEACHER_SUBJECTS : "teaches"
    USERS ||--o{ STUDENT_ENROLLMENTS : "enrolls in"
    USERS ||--o{ QUIZZES : "authors"
    USERS ||--o{ STUDENT_QUIZ_RESULTS : "completes"
    USERS ||--o{ UPLOADED_DOCUMENTS : "uploads"
    USERS ||--o{ NOTES : "writes"
    USERS ||--o{ AI_CHAT_HISTORY : "participates in"
    USERS ||--o{ CODE_EXPLANATION_RECORDS : "analyzes"
    USERS ||--o{ STUDENT_FLASHCARDS : "creates"
    USERS ||--o{ STUDENT_STUDY_PLANS : "plans"

    SUBJECTS ||--o{ CHAPTERS : "contains"
    SUBJECTS ||--o{ TEACHER_SUBJECTS : "assigned to"
    SUBJECTS ||--o{ STUDENT_ENROLLMENTS : "receives"
    SUBJECTS ||--o{ QUIZZES : "evaluates"
    SUBJECTS ||--o{ UPLOADED_DOCUMENTS : "associates"
    SUBJECTS ||--o{ NOTES : "categorizes"

    CHAPTERS ||--o{ QUIZZES : "tests"
    CHAPTERS ||--o{ UPLOADED_DOCUMENTS : "supplements"
    CHAPTERS ||--o{ NOTES : "references"

    QUIZZES ||--o{ QUESTIONS : "contains"
    QUIZZES ||--o{ STUDENT_QUIZ_RESULTS : "graded in"

    USERS {
        uuid id PK
        varchar email UK
        varchar password
        varchar role
        boolean enabled
        boolean account_non_expired
        boolean account_non_locked
        boolean credentials_non_expired
        timestamptz created_at
        timestamptz updated_at
    }

    USER_PROFILES {
        uuid id PK
        uuid user_id FK
        varchar first_name
        varchar last_name
        varchar department
        varchar enrollment_number
        varchar teacher_verification_status
        varchar rejection_reason
        timestamptz created_at
        timestamptz updated_at
    }

    SUBJECTS {
        uuid id PK
        varchar code UK
        varchar name
        varchar description
        timestamptz created_at
        timestamptz updated_at
    }

    CHAPTERS {
        uuid id PK
        uuid subject_id FK
        varchar title
        int chapter_number
        varchar description
        timestamptz created_at
        timestamptz updated_at
    }

    STUDENT_ENROLLMENTS {
        uuid id PK
        uuid student_id FK
        uuid subject_id FK
        varchar status
        timestamptz enrolled_at
        timestamptz updated_at
    }

    TEACHER_SUBJECTS {
        uuid id PK
        uuid teacher_id FK
        uuid subject_id FK
        timestamptz assigned_at
    }

    QUIZZES {
        uuid id PK
        uuid subject_id FK
        uuid chapter_id FK
        uuid created_by FK
        varchar title
        varchar description
        varchar quiz_type
        varchar status
        int time_limit_minutes
        double passing_score
        timestamptz created_at
        timestamptz updated_at
    }

    QUESTIONS {
        uuid id PK
        uuid quiz_id FK
        text question_text
        varchar option_a
        varchar option_b
        varchar option_c
        varchar option_d
        varchar correct_answer
        text explanation
        varchar difficulty
        int marks
        int question_order
        varchar source
    }

    STUDENT_QUIZ_RESULTS {
        uuid id PK
        uuid quiz_id FK
        uuid student_id FK
        double score
        int total_questions
        int correct_answers
        boolean passed
        int attempt_number
        timestamptz completed_at
    }

    UPLOADED_DOCUMENTS {
        uuid id PK
        uuid teacher_id FK
        uuid subject_id FK
        uuid chapter_id FK
        varchar original_file_name
        varchar stored_file_name
        varchar file_path
        varchar content_type
        bigint file_size
        text extracted_text
        varchar processing_status
        boolean active
        timestamptz created_at
        timestamptz updated_at
    }

    VECTOR_STORE {
        uuid id PK
        text content
        jsonb metadata
        vector_768 embedding
    }
```

---

## 2. Table Specifications & Data Dictionaries

### 2.1 Core Authentication & User Management

#### `users`
Primary authentication table. All passwords stored as BCrypt hashes.
* `id` (`uuid`, PK): Primary key identifier.
* `email` (`varchar(255)`, NOT NULL, UNIQUE): Unique login email.
* `password` (`varchar(255)`, NOT NULL): BCrypt hash (`$2a$10$...`).
* `role` (`varchar(255)`, NOT NULL): Check constraint `CHECK (role IN ('ADMIN', 'TEACHER', 'STUDENT'))`.
* `enabled` (`boolean`, NOT NULL): Account active status.
* `account_non_expired` (`boolean`, NOT NULL): Account expiration flag.
* `account_non_locked` (`boolean`, NOT NULL): Account lockout flag.
* `credentials_non_expired` (`boolean`, NOT NULL): Password expiration flag.
* `created_at`, `updated_at` (`timestamptz`, NOT NULL): Audit timestamps.

#### `user_profiles`
Extended profile information linked 1-to-1 with `users`.
* `id` (`uuid`, PK): Primary key.
* `user_id` (`uuid`, NOT NULL, FK -> `users(id)`): Linked user reference.
* `first_name` (`varchar(255)`, NOT NULL): User given name.
* `last_name` (`varchar(255)`, NOT NULL): User surname.
* `department` (`varchar(255)`): Academic department.
* `enrollment_number` (`varchar(255)`): Student registration ID.
* `teacher_verification_status` (`varchar(255)`): Enum (`PENDING`, `APPROVED`, `REJECTED`).
* `rejection_reason` (`varchar(255)`): Reason logged on administrator rejection.
* `created_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `password_reset_tokens`
Ephemeral tokens for self-service password recovery.
* `id` (`uuid`, PK): Primary key.
* `token` (`varchar(255)`, NOT NULL, UNIQUE): Secure random reset token.
* `user_id` (`uuid`, NOT NULL, FK -> `users(id)` ON DELETE CASCADE): Target user.
* `expiry_date` (`timestamptz`, NOT NULL): 1-hour expiration timestamp.
* `used` (`boolean`, NOT NULL): Single-use consumption flag.
* `created_at` (`timestamptz`, NOT NULL).

---

### 2.2 Academic Curriculum & Enrollments

#### `subjects`
Course container representing an academic discipline.
* `id` (`uuid`, PK): Primary key.
* `code` (`varchar(255)`, NOT NULL, UNIQUE): Course code (e.g., `CS101`).
* `name` (`varchar(255)`, NOT NULL): Subject title.
* `description` (`varchar(255)`): Course summary.
* `created_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `chapters`
Sequential learning modules belonging to a subject.
* `id` (`uuid`, PK): Primary key.
* `subject_id` (`uuid`, NOT NULL, FK -> `subjects(id)`): Parent subject.
* `title` (`varchar(255)`, NOT NULL): Chapter title.
* `chapter_number` (`integer`, NOT NULL): Sequence ordering index (1, 2, 3...).
* `description` (`varchar(255)`): Chapter syllabus summary.
* `created_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `student_enrollments`
Student registration and course progress status.
* `id` (`uuid`, PK): Primary key.
* `student_id` (`uuid`, NOT NULL, FK -> `users(id)`): Enrolled student.
* `subject_id` (`uuid`, NOT NULL, FK -> `subjects(id)`): Target subject.
* `status` (`varchar(255)`, NOT NULL): Enum (`ACTIVE`, `COMPLETED`, `DROPPED`).
* `enrolled_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `teacher_subjects`
Faculty subject assignments managed by administrators.
* `id` (`uuid`, PK): Primary key.
* `teacher_id` (`uuid`, NOT NULL, FK -> `users(id)`): Assigned teacher.
* `subject_id` (`uuid`, NOT NULL, FK -> `subjects(id)`): Assigned subject.
* `assigned_at` (`timestamptz`, NOT NULL).

---

### 2.3 Assessment Engine

#### `quizzes`
Assessment definition linked to chapters or subjects.
* `id` (`uuid`, PK): Primary key.
* `subject_id` (`uuid`, NOT NULL, FK -> `subjects(id)`): Course scope.
* `chapter_id` (`uuid`, FK -> `chapters(id)`): Chapter scope (null for final exam).
* `created_by` (`uuid`, NOT NULL, FK -> `users(id)`): Authoring user.
* `title` (`varchar(255)`, NOT NULL): Quiz title.
* `description` (`varchar(255)`): Instructions and summary.
* `quiz_type` (`varchar(255)`, NOT NULL): Enum (`CHAPTER`, `FINAL_EXAM`, `PRACTICE`).
* `status` (`varchar(255)`, NOT NULL): Enum (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
* `time_limit_minutes` (`integer`, NOT NULL): Duration limit.
* `passing_score` (`double precision`, NOT NULL): Passing threshold (e.g. 80.0 for chapters, 75.0 for final).
* `created_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `questions`
Multiple-choice questions belonging to a quiz.
* `id` (`uuid`, PK): Primary key.
* `quiz_id` (`uuid`, NOT NULL, FK -> `quizzes(id)`): Parent quiz.
* `question_text` (`text`, NOT NULL): Question stem.
* `option_a`, `option_b`, `option_c`, `option_d` (`varchar(255)`, NOT NULL): Distinct choices.
* `correct_answer` (`varchar(255)`, NOT NULL): Answer letter (`A`, `B`, `C`, or `D`).
* `explanation` (`text`): Educational justification for the correct answer.
* `difficulty` (`varchar(255)`): Enum (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`).
* `marks` (`integer`, NOT NULL): Point weight (default 1).
* `question_order` (`integer`, NOT NULL): Presentation order.
* `source` (`varchar(255)`): Origin (`MANUAL` or `AI_GENERATED`).

#### `student_quiz_results`
Historical assessment attempts and scoring records.
* `id` (`uuid`, PK): Primary key.
* `quiz_id` (`uuid`, NOT NULL, FK -> `quizzes(id)`): Evaluated quiz.
* `student_id` (`uuid`, NOT NULL, FK -> `users(id)`): Attempting student.
* `score` (`double precision`, NOT NULL): Percentage score achieved.
* `total_questions` (`integer`, NOT NULL): Questions in quiz.
* `correct_answers` (`integer`, NOT NULL): Correctly answered count.
* `passed` (`boolean`, NOT NULL): Whether score met or exceeded `passing_score`.
* `attempt_number` (`integer`, NOT NULL): Incrementing attempt count.
* `completed_at` (`timestamptz`, NOT NULL): Submission timestamp.

---

### 2.4 Document Management & Vector Store

#### `uploaded_documents`
Physical files uploaded by faculty and processed through Apache Tika.
* `id` (`uuid`, PK): Primary key.
* `teacher_id` (`uuid`, NOT NULL, FK -> `users(id)`): Uploader.
* `subject_id`, `chapter_id` (`uuid`, FK -> `subjects(id)`, `chapters(id)`): Scope.
* `original_file_name` (`varchar(255)`, NOT NULL): Client file name.
* `stored_file_name` (`varchar(255)`, NOT NULL): UUID-prefixed file name on disk.
* `file_path` (`varchar(255)`, NOT NULL): Absolute storage path.
* `content_type` (`varchar(255)`, NOT NULL): MIME type (`application/pdf`, etc.).
* `file_size` (`bigint`, NOT NULL): Size in bytes.
* `extracted_text` (`text`): Full extracted plain text.
* `processing_status` (`varchar(255)`, NOT NULL): Enum (`PENDING`, `COMPLETED`, `FAILED`).
* `active` (`boolean`, NOT NULL): Soft moderation toggle.
* `created_at`, `updated_at` (`timestamptz`, NOT NULL).

#### `vector_store` (`pgvector`)
High-dimensional vector storage managed by Spring AI `PgVectorStore`.
* `id` (`uuid`, PK, DEFAULT `uuid_generate_v4()`): Chunk vector identifier.
* `content` (`text`): Chunk plain text (800 token boundary).
* `metadata` (`jsonb`): JSON metadata containing `documentId`, `chunkIndex`, `subjectId`.
* `embedding` (`vector(768)`): 768-dimensional dense vector generated by `nomic-embed-text:latest`.
* **Index:** `vector_store_embedding_idx` HNSW index using `vector_cosine_ops`.

---

### 2.5 Generative AI Persistence & Telemetry

#### `ai_chat_history`
Multi-turn conversational history for the student AI tutor.
* `id` (`uuid`, PK): Primary key.
* `user_id` (`uuid`, NOT NULL, FK -> `users(id)`): Student participant.
* `conversation_id` (`varchar(255)`, NOT NULL): Multi-turn session thread ID.
* `user_message` (`text`, NOT NULL): Student query.
* `ai_response` (`text`, NOT NULL): Generated AI response.
* `created_at` (`timestamptz`, NOT NULL).

#### `ai_telemetry_records`
Audit and performance telemetry for every LLM and embedding invocation.
* `id` (`uuid`, PK): Primary key.
* `operation_id` (`varchar(255)`, NOT NULL): Unique operation UUID.
* `feature` (`varchar(255)`, NOT NULL): Feature name (`AI_TUTOR`, `RAG_QUERY`, `QUIZ_GENERATION`).
* `provider` (`varchar(255)`, NOT NULL): Provider identifier (`Ollama`).
* `model` (`varchar(255)`, NOT NULL): Model name (`qwen2.5-coder:0.5b`).
* `status` (`varchar(255)`, NOT NULL): Status (`SUCCESS`, `ERROR`, `FALLBACK`).
* `start_time`, `completion_time` (`timestamptz`, NOT NULL): Execution window.
* `execution_latency_ms` (`bigint`, NOT NULL): Latency in milliseconds.
* `prompt_tokens`, `completion_tokens`, `total_tokens` (`integer`): Token counts.
* `estimated_cost_usd` (`double precision`): Local models = $0.00.
* `usage_provenance` (`varchar(255)`, NOT NULL): `MEASURED` or `ESTIMATED`.
* `user_id` (`uuid`, FK -> `users(id)`), `user_email` (`varchar(255)`): Initiator.
* `error_message` (`varchar(255)`): Error message if failed.
* `created_at` (`timestamptz`, NOT NULL).

#### Other Specialized AI Tables
* `code_explanation_records`: Stores code snippets, static explanations, time and space complexity.
* `student_flashcards`: Question-answer flashcard decks saved by students.
* `student_study_plans`: Personalized daily study plans with constrained daily study hours.
* `notes`: Teacher and student lecture notes with rich Markdown content.
* `infrastructure_checks`: Periodic database and system health records.

---

## 3. Database Initialization & Safety Protocol

1. **pgvector Extension Initialization:**
   Executed via `docker/init-db/01-init-pgvector.sql` during database container startup:
   ```sql
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
2. **Schema Baseline:**
   Applied via Hibernate `ddl-auto: update` or `docker/migrations/V1__initial_schema_baseline.sql`.
3. **Database Test Isolation:**
   Automated JUnit tests explicitly connect to `learning_assistant_test_db`. The application production database (`learning_assistant_db`) is protected by `TestDatabaseSafetyGuard`, which immediately aborts test suites if a test connection attempts to run against the production database.
