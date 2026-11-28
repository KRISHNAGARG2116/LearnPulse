# Database Performance & Optimization Report — LearnPulse AI LMS

**Database Engine:** PostgreSQL 16.14 (`pgvector/pgvector:pg16`) + `pgvector` v0.8.2  
**ORM / Pool:** Hibernate ORM 6.4.4 / Spring Data JPA + HikariCP  

---

## 1. Executive Summary

The persistence tier uses PostgreSQL 16 with `pgvector` (v0.8.2) for both relational LMS data (19 tables) and 768-dimensional semantic embeddings (`vector_store`). Relational B-tree indexes, an HNSW vector index (`vector_cosine_ops`), HikariCP connection pooling, and isolated test database protections are active and verified.

> [!NOTE]
> **Historical vs. Fresh Evidence:** Schema and `pgvector` baseline checks (`week15-evidence/database-pgvector-verification.txt`) and container restart persistence (`week15-evidence/persistence-restart-tests.txt`) are from Week 15. Post-cleanup, database connectivity, table counts, vector chunk retrieval, and study-plan/quiz persistence were freshly verified against `learning_assistant_db`.

---

## 2. Connection Pool & JPA Configuration

Configured in `src/main/resources/application.yml` and `docker-compose.yml`:
- **HikariCP Pool (`LearningAssistantHikariCP`):**
  - `maximum-pool-size: 10`
  - `minimum-idle: 5`
  - `idle-timeout: 300000` ms (5 min)
  - `connection-timeout: 20000` ms (20 sec)
- **Container Resource Limits (`docker-compose.yml`):**
  - `db` service capped at `1.5` CPUs, `1024M` RAM (`0.25` CPU / `256M` reservation).
- **Schema Baseline & Vector Extension:**
  - `docker/init-db/01-init-pgvector.sql` initializes `uuid-ossp` and `vector` extensions.
  - `docker/migrations/V1__initial_schema_baseline.sql` captures the baseline relational and index DDL.

---

## 3. Indexing & Vector Search Optimization

### A. Relational B-Tree Indexes (Verified in Entities & `V1__initial_schema_baseline.sql`)
- `uploaded_documents`: `idx_doc_teacher_active (teacher_id, active)`, `idx_doc_subject_active (subject_id, active)`
- `user_profiles`: `idx_user_profile_teacher_status (user_id, teacher_verification_status)`
- `ai_telemetry_records`: `idx_ai_telemetry_user_feature (user_id, feature)`, `idx_ai_telemetry_feature_status (feature, status)`, `idx_ai_telemetry_created_at (created_at)`
- `ai_chat_history`: `idx_chat_history_user_conv (user_id, conversation_id)`, `idx_chat_history_created (created_at)`
- `student_quiz_results`: `idx_quiz_result_student_time (student_id, attempted_at)`, `idx_quiz_result_quiz_id (quiz_id)`
- `student_study_plans`: `idx_study_plan_user (user_id)`, `idx_study_plan_created (created_at)`
- `code_explanation_records`: `idx_code_expl_user (user_id)`, `idx_code_expl_created (created_at)`
- `student_flashcards`: `idx_flashcards_user (user_id)`, `idx_flashcards_created (created_at)`

### B. `pgvector` HNSW Vector Index (`PgVectorStoreConfig.java`)
- **Index:** `vector_store_embedding_idx` using `HNSW` with `COSINE_DISTANCE` (`vector_cosine_ops`) on `768`-dimension embeddings (`nomic-embed-text:latest`).
- **RAG Retrieval Optimization:** `DocumentRagService` bounds retrieved context to `top-2` chunks (with `similarityThreshold = 0.5`) to minimize prompt payload size and CPU inference latency while preserving source grounding.

---

## 4. Persistence & Isolation Verification

| Check | Result | Evidence |
|---|---|---|
| **PostgreSQL + pgvector Connectivity** | **PASS** (Fresh) | `GET /api/v1/status` reports `learning_assistant_db`, `connected: true`, `pgvectorInstalled: true`, `pgvectorVersion: 0.8.2` |
| **Schema & Active Data Integrity** | **PASS** (Fresh) | `learning_assistant_db` contains 19 tables, 3 active users (`ADMIN`, `TEACHER`, `STUDENT`), subjects, chapters, documents, quizzes, `vector_store`, and `ai_telemetry_records` |
| **Volume Persistence Across Restarts** | **PASS** (Historical + Fresh) | `week15-evidence/persistence-restart-tests.txt`; fresh multi-restart verification retained all user accounts and saved study plans (`lmsinternship_postgres_data`) |
| **Study Plan & Quiz Persistence** | **PASS** (Fresh) | AI Quiz (`c969d9e2-bd1d-408b-9a61-30efe133e0bd`) persisted in `quizzes`/`questions`; saved study plan (`Exam Revision (2026-12-12)`) retrieved via `GET /api/student/study-plans` |
| **Test Database Isolation** | **PASS** (Fresh Unit) | `learning_assistant_test_db` exists separately; `TestDatabaseSafetyGuardTest` (`2/2`) blocks `learning_assistant_db` and allows `learning_assistant_test_db` |

---

## 5. Limitations & Outstanding Benchmarks
- **Query Latency / Load Benchmarks (`EXPLAIN ANALYZE`, concurrent TPS):** **NOT VERIFIED** — no synthetic load test or `EXPLAIN ANALYZE` profiling under large dataset sizes (e.g., 100k+ rows) was executed during this internship.
- **Hibernate `ddl-auto: update`:** Currently enabled for development/demo convenience; for strict production deployments, switch to `validate` with Flyway/Liquibase migrations.
- **`spring.jpa.open-in-view`:** Enabled by Spring Boot default (logged as a startup warning); disabling it (`false`) is recommended in future hardening to prevent lazy-loading queries during view serialization.
