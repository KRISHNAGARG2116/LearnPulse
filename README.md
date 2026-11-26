# LearnPulse AI LMS — Enterprise AI-Powered Learning Management System

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![Java Version](https://img.shields.io/badge/Java-21%20LTS-orange.svg)]()
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.5-green.svg)]()
[![React](https://img.shields.io/badge/React-19.0-blue.svg)]()
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-blue.svg)]()
[![AI Engine](https://img.shields.io/badge/AI-Ollama%20%7C%20Spring%20AI-purple.svg)]()

LearnPulse AI LMS is an enterprise-grade Learning Management System that combines mastery-based course progression with a private, self-hosted Artificial Intelligence subsystem. Featuring a context-aware Retrieval-Augmented Generation (RAG) engine, automated document ingestion, adaptive assessments, and multi-role academic administration, LearnPulse operates entirely on local infrastructure with zero recurring external AI API costs.

---

## 📋 Table of Contents
1. [Project Overview & Problem Statement](#-project-overview--problem-statement)
2. [Key Implemented Capabilities](#-key-implemented-capabilities)
3. [Technology Stack](#-technology-stack)
4. [System Architecture](#-system-architecture)
5. [Role-Based Access Control (RBAC)](#-role-based-access-control-rbac)
6. [AI Subsystem & RAG Implementation](#-ai-subsystem--rag-implementation)
7. [Database & pgvector Architecture](#-database--pgvector-architecture)
8. [Project Directory Structure](#-project-directory-structure)
9. [Prerequisites](#-prerequisites)
10. [Environment Configuration (.env)](#-environment-configuration-env)
11. [Quick Start with Docker Compose](#-quick-start-with-docker-compose)
12. [Local Bare-Metal Development Setup](#-local-bare-metal-development-setup)
13. [Postman API Collection & Testing](#-postman-api-collection--testing)
14. [Automated Testing & Database Isolation](#-automated-testing--database-isolation)
15. [Documentation Index](#-documentation-index)
16. [Known Limitations & Future Roadmap](#-known-limitations--future-roadmap)

---

## 🎯 Project Overview & Problem Statement

Modern educational platforms often struggle with three fundamental challenges:
1. **Linear Disconnect:** Students lack adaptive, sequential mastery gates, allowing them to advance without truly understanding prerequisite concepts.
2. **Manual Faculty Burden:** Teachers spend disproportionate time manually drafting assessments, summarizing lecture notes, and grading questions rather than mentoring.
3. **Privacy & API Costs:** Cloud-hosted AI solutions expose institutional documents to third-party providers and incur unpredictable token-billing charges.

**LearnPulse AI LMS resolves these challenges by:**
* Enforcing strict, server-side sequential unlocking of course modules ($N \to N+1$) conditioned on $\ge 80\%$ quiz scores.
* Integrating a local RAG engine powered by Spring AI and Ollama that automatically ingests lecture notes (PDF/DOCX/TXT) and creates grounded assessments.
* Storing embeddings directly in PostgreSQL using `pgvector` with HNSW cosine distance indexing.
* Offering students on-demand AI tutoring, code static analysis with Big-O complexity, time-bounded study planners, and active recall flashcards.

---

## ✨ Key Implemented Capabilities

### 🎓 Student Experience
* **Course Catalog & Self-Enrollment:** Browse academic subjects and self-enroll in courses.
* **Mastery-Based Progression:** Chapter 1 unlocked by default; subsequent chapters unlock only upon passing previous chapter quizzes ($\ge 80\%$). Final course assessment unlocks upon completing all chapters ($\ge 75\%$ for course mastery).
* **Interactive Assessment Launcher:** Immediate question-level feedback with educational rationale ("Reveal Answer"), time limits, and attempt scoring.
* **AI Academic Tutor:** Multi-turn conversational chat with contextual memory for clear, step-by-step guidance.
* **Document RAG Assistant:** Ask questions about specific syllabus PDFs with strict grounding in text facts.
* **AI Code Explainer:** Static code analysis parsing execution flow, data structures, and Big-O time and space complexity with prompt-injection defense.
* **Bounded Study Planner:** Personalized exam schedules strictly constrained so total daily task hours never exceed available study hours.
* **Active Recall Flashcards:** Automated extraction of question-answer study cards from uploaded lecture notes.

### 👩‍🏫 Teacher Workspace
* **Curriculum Authoring:** Create subjects, organize sequential chapters, and structure course modules.
* **Automated Document Ingestion:** Upload syllabus and lecture files (PDF, DOC, DOCX, TXT) with automatic Apache Tika extraction, token chunking (800 tokens), and vector embedding.
* **AI Assessment Generator:** Generate 4-choice multiple-choice questions (MCQs) directly from uploaded documents or raw text with customizable difficulty.
* **Manual Question Pool:** Author, update, reorder, and tag questions into reusable quiz pools.
* **Class Roster & Enrollment Tracking:** View enrolled students and monitor module completion rates.

### 🛡️ Administrator Command Console
* **Platform Analytics:** Real-time dashboards showing user growth, active students/teachers, course enrollments, and quiz completion averages.
* **AI Telemetry & Audit Logs:** Monitor latency, token consumption, and execution status for every local LLM call.
* **User Lifecycle Management:** Paginated user directory with role assignment (`STUDENT`, `TEACHER`, `ADMIN`), activation toggles, and secure password reset triggers.
* **Faculty Verification Workflow:** Dedicated review queue for incoming teacher registrations with one-click approval or rejection with audited reasons.
* **Academic Subject Assignment:** Assign verified faculty members to specific academic subjects.
* **Content Moderation:** Soft-activation toggles to review, approve, or hide documents and quizzes.

---

## 💻 Technology Stack

| Layer | Technologies & Tools |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, Axios, React Hook Form, Context API |
| **Reverse Proxy** | Nginx 1.27 Alpine (Gzip compression, security headers, `/api/` reverse proxy) |
| **Backend** | Spring Boot 3.2.5, Java 21 (Eclipse Temurin), Maven 3.9 |
| **Security** | Spring Security 6, JJWT 0.12.5 (HMAC-SHA384), BCrypt Password Hashing, RBAC |
| **Database** | PostgreSQL 16 with `pgvector` (0.7.0+) extension |
| **Vector Indexing** | HNSW (Hierarchical Navigable Small World) with Cosine Distance |
| **Document Processing** | Apache Tika 2.9.2, Apache PDFBox 2.0.30, Spring AI TokenTextSplitter |
| **AI Framework** | Spring AI 0.8.1, Ollama 0.3.14 Container |
| **AI Models** | `qwen2.5-coder:0.5b` (Inference & Assessment), `nomic-embed-text:latest` (768-dim Embeddings) |
| **Orchestration** | Docker Compose v2 with container health checks and isolated bridge network |
| **API Docs** | SpringDoc OpenAPI 2.5.0, Swagger UI 5.x, Postman Collection v2.1.0 |

---

## 🏛️ System Architecture

LearnPulse AI LMS uses a modern, multi-tier micro-service container architecture:

```
[ Client Browser (React 19 SPA) ]
               │
               ▼ (HTTP Port 3000 / 80)
┌──────────────────────────────────────────────────┐
│             Nginx 1.27 Reverse Proxy             │
│  - Serves static assets & SPA index fallback     │
│  - Enforces gzip compression & security headers  │
│  - Proxies /api/* to Spring Boot Backend         │
└───────────────────────┬──────────────────────────┘
                        │
                        ▼ (Internal Port 8080)
┌──────────────────────────────────────────────────┐
│      Spring Boot 3.2.5 Backend (Java 21)         │
│  - Spring Security Filter Chain (Stateless JWT)  │
│  - REST Controllers (Student, Teacher, Admin, AI)│
│  - Document Ingestion & Chunking Pipeline        │
│  - Course Progression & Assessment Engine        │
│  - Spring AI ChatClient & EmbeddingClient        │
└───┬──────────────────────────┬───────────────────┘
    │                          │
    ▼ (Internal Port 5432)     ▼ (Internal Port 11434)
┌───────────────────────┐  ┌───────────────────────┐
│ PostgreSQL 16 + Vector│  │  Ollama 0.3.14 Local  │
│ - Relational Tables   │  │  - qwen2.5-coder:0.5b │
│ - vector_store (HNSW) │  │  - nomic-embed-text   │
│ - Persistent Volume   │  │  - Persistent Volume  │
└───────────────────────┘  └───────────────────────┘
```

For complete technical specifications, see [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md).

---

## 👥 Role-Based Access Control (RBAC)

| Capability / Resource | Public | `STUDENT` | `TEACHER` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| Account Registration & Login | ✅ | ✅ | ✅ | ✅ (Login only) |
| Self-Service Password Reset | ✅ | ✅ | ✅ | ✅ |
| Subject Catalog Browsing | ❌ | ✅ | ✅ | ✅ |
| Course Enrollment & Progression | ❌ | ✅ | ❌ | ❌ |
| Quiz Execution & Progress Tracking | ❌ | ✅ | ❌ | ❌ |
| AI Tutor, Code Explainer, Study Planner | ❌ | ✅ | ❌ | ❌ |
| Subject & Chapter Authoring | ❌ | ❌ | ✅ | ✅ |
| Document Upload & AI Quiz Generation | ❌ | ❌ | ✅ | ✅ |
| Question Pool Authoring & Publishing | ❌ | ❌ | ✅ | ✅ |
| User Directory & Role Assignment | ❌ | ❌ | ❌ | ✅ |
| Teacher Verification (Approve/Reject) | ❌ | ❌ | ❌ | ✅ |
| Teacher-Subject Faculty Assignment | ❌ | ❌ | ❌ | ✅ |
| AI Telemetry & Usage Analytics | ❌ | ❌ | ❌ | ✅ |

---

## 🧠 AI Subsystem & RAG Implementation

```mermaid
sequenceDiagram
    autonumber
    actor User as Student / Faculty
    participant API as REST Controller
    participant Tika as Apache Tika / PDFBox
    participant Splitter as TokenTextSplitter (800)
    participant Embed as EmbeddingClient
    participant Store as PgVectorStore (HNSW)
    participant Ollama as Ollama Server

    Note over User,Store: Document Ingestion Pipeline
    User->>API: Upload Document (PDF/DOCX/TXT)
    API->>Tika: Extract full text content
    API->>Splitter: Split into 800-token chunks (100 overlap)
    API->>Embed: Generate 768-dim embeddings (nomic-embed-text)
    Embed->>Ollama: POST /api/embeddings
    Ollama-->>Embed: Vector array
    API->>Store: Persist chunks and vectors to vector_store

    Note over User,Ollama: Grounded RAG Query Pipeline
    User->>API: POST /api/ai/ask-document { docId, question }
    API->>Embed: Generate embedding for question
    API->>Store: Cosine distance search (topK=4, threshold=0.5)
    Store-->>API: 4 nearest-neighbor grounded chunks
    API->>Ollama: Prompt with grounded context (qwen2.5-coder)
    Ollama-->>API: Synthesized factual answer
    API-->>User: HTTP 200 { answer, grounded: true }
```

For complete prompt templates and model configurations, see [docs/AI_ARCHITECTURE.md](docs/AI_ARCHITECTURE.md).

---

## 🗄️ Database & pgvector Architecture

The application database `learning_assistant_db` includes 19 normalized relational tables:
* **Authentication & Identity:** `users`, `user_profiles`, `password_reset_tokens`.
* **Academic Curriculum:** `subjects`, `chapters`, `teacher_subjects`, `student_enrollments`.
* **Assessment Engine:** `quizzes`, `questions`, `student_quiz_results`.
* **Content Management:** `uploaded_documents`, `notes`.
* **AI & Embeddings:** `vector_store`, `ai_chat_history`, `ai_telemetry_records`, `code_explanation_records`, `student_flashcards`, `student_study_plans`.
* **System Operations:** `infrastructure_checks`.

### Vector Store Specification
```sql
CREATE TABLE public.vector_store (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content TEXT,
    metadata JSONB,
    embedding VECTOR(768)
);
CREATE INDEX vector_store_embedding_idx ON public.vector_store USING hnsw (embedding vector_cosine_ops);
```

For complete entity definitions and ER diagrams, see [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

---

## 📂 Project Directory Structure

```text
lms internship/
├── docs/                                # Technical Documentation & Architecture
│   ├── SYSTEM_ARCHITECTURE.md           # Multi-tier system architecture
│   ├── API_DOCUMENTATION.md             # Complete REST API reference
│   ├── DATABASE_SCHEMA.md               # PostgreSQL & pgvector schema & ER diagram
│   ├── AI_ARCHITECTURE.md               # RAG, Ollama & Prompt specifications
│   ├── INSTALLATION_AND_SETUP.md        # Deployment & configuration guide
│   └── POSTMAN_TESTING_GUIDE.md         # Postman collection execution guide
├── docker/                              # Database initialization & migrations
│   ├── init-db/01-init-pgvector.sql     # pgvector & uuid-ossp extension init
│   └── migrations/                      # Flyway baseline schema migrations
├── src/                                 # Unified Source Directory
│   ├── api/                             # Axios client & request interceptors
│   ├── context/                         # AuthContext state management
│   ├── layouts/                         # Application shells & responsive sidebars
│   ├── pages/                           # Role-based React pages
│   │   ├── admin/                       # Dashboard, Users, Teachers, Moderation
│   │   ├── auth/                        # Login, Register, Forgot Password
│   │   ├── student/                     # Progression, Quizzes, AI Tutor, Code, Plans
│   │   └── teacher/                     # Curriculum, Quizzes, Questions, Students
│   └── main/                            # Backend Spring Boot Source
│       ├── java/com/learnpulse/backend/
│       │   ├── ai/                      # PromptManager & StructuredAiOutputParser
│       │   ├── config/                  # AdminAccountInitializer & VectorStoreConfig
│       │   ├── controller/              # 24 REST Controllers
│       │   ├── dto/                     # Strongly-typed Request/Response records
│       │   ├── entity/                  # JPA Entities (Role, Quiz, Document, etc.)
│       │   ├── repository/              # Spring Data JPA Repositories
│       │   ├── security/                # JWT Filter, Providers, SecurityConfig
│       │   └── service/                 # Business logic, RAG & Grading services
│       └── resources/
│           └── application.yml          # Core Spring Boot application properties
├── LMS_API_Collection.postman_collection.json # 64-request interactive Postman suite
├── LMS_Environment.postman_environment.json    # Sanitized environment template
├── Dockerfile                           # Backend Spring Boot container image
├── Dockerfile.frontend                  # Frontend Nginx + React container image
├── docker-compose.yml                   # Production multi-service orchestration
├── nginx.conf                           # Nginx reverse proxy configuration
├── pom.xml                              # Maven build descriptor (Java 21)
├── package.json                         # Frontend dependencies & Vite scripts
├── .env.example                         # Sanitized environment variable template
└── README.md                            # Release Documentation & Runbook
```

---

## ⚙️ Prerequisites

* **Docker:** Engine 24.0+ and Docker Compose v2.20+
* **Java:** JDK 21 (LTS) (Required for bare-metal build)
* **Maven:** 3.8.5+ (Required for bare-metal build)
* **Node.js:** 18.0+ / 20.0+ (Required for bare-metal frontend build)

---

## 🔐 Environment Configuration (.env)

Before launching, copy the template and configure your environment:
```bash
cp .env.example .env
```

### Essential Settings in `.env`
* `SPRING_PROFILES_ACTIVE=prod`: Enforces strict JWT validation.
* `DB_PASSWORD`: Set a secure database password.
* `JWT_SECRET`: Generate a valid 256-bit Base64 key:
  ```bash
  openssl rand -base64 64
  ```
* `ADMIN_PASSWORD`: Set a strong administrator password. Required on first startup to initialize the default administrator account (`admin@learnpulse.ai`).

---

## 🚀 Quick Start with Docker Compose

Both `Dockerfile` (multi-stage Maven 3.9.6 / Java 21 builder → JRE 21 runtime) and `Dockerfile.frontend` (multi-stage Node 20 / Vite builder → Nginx 1.27) are self-contained. Deploy the entire stack (Database, Ollama, Backend, Frontend) from a fresh clone without pre-building a host JAR:

```bash
# 1. Build and start containers in background
docker compose up -d --build

# 2. Verify all 4 containers reach healthy status
docker compose ps

# 3. Pull required AI models into Ollama (First-time setup only; not auto-downloaded)
docker exec -it lmsinternship-ollama ollama pull qwen2.5-coder:0.5b
docker exec -it lmsinternship-ollama ollama pull nomic-embed-text:latest

# 4. Access Web Application
# Open http://localhost:3000 in your browser
```

### Stopping Services
```bash
# Graceful stop preserving database volumes
docker compose down

# View live container logs
docker compose logs -f backend
```

For comprehensive instructions, see [docs/INSTALLATION_AND_SETUP.md](docs/INSTALLATION_AND_SETUP.md).

---

## 💻 Local Bare-Metal Development Setup

### Backend (Spring Boot)
```bash
# Ensure PostgreSQL (port 5432) and Ollama (port 11434) are running locally
mvn clean package -DskipTests
mvn spring-boot:run
```
The REST API starts on `http://localhost:8080`. Swagger documentation is accessible at `http://localhost:8080/swagger-ui.html`.

### Frontend (React 19)
```bash
# Install NPM dependencies
npm install

# Start Vite dev server with hot reload
npm run dev
```
The client starts on `http://localhost:5173`.

---

## 🧪 Postman API Collection & Testing

An interactive Postman collection covering all 64 implemented backend endpoints is provided:
* **Collection:** `LMS_API_Collection.postman_collection.json`
* **Environment:** `LMS_Environment.postman_environment.json`
* **Testing Guide:** [docs/POSTMAN_TESTING_GUIDE.md](docs/POSTMAN_TESTING_GUIDE.md)

### Highlights
* Automated token extraction on login requests (`admin_token`, `teacher_token`, `student_token`).
* Negative tests verifying unauthenticated access (401) and student/teacher attempts to access admin APIs (403).
* 100% pass rate across executed verification suites.

---

## 🛡️ Database Safety & Minimal Test Setup

The release repository retains a minimal test safety setup (`TestDatabaseSafetyGuard`, `TestDatabaseSafetyExecutionListener`, and `TestDatabaseSafetyGuardTest`) rather than the broader development test suite:

```bash
# Run the database safety unit verification
mvn test
```

### Safety Guard Mechanism
To prevent accidental data loss if future integration tests are added, `src/test/resources/application.yml` targets `learning_assistant_test_db` (and expects `TEST_DB_PASSWORD` and `JWT_SECRET` via environment variables when booting a Spring context):
* `TestDatabaseSafetyGuard` and `TestDatabaseSafetyExecutionListener` inspect the active JDBC URL and catalog prior to execution.
* If any test targets the production database (`learning_assistant_db`), execution **aborts immediately** with an `IllegalStateException`.

---

## 📚 Documentation Index

| Document | Description |
| :--- | :--- |
| **[docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md)** | Layered system architecture, JWT flow, and Docker deployment topology |
| **[docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)** | Complete REST API endpoint reference and DTO schemas |
| **[docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)** | PostgreSQL table specifications, constraints, and Mermaid ER diagram |
| **[docs/AI_ARCHITECTURE.md](docs/AI_ARCHITECTURE.md)** | RAG pipeline, prompt templates, vector store, and telemetry logging |
| **[docs/INSTALLATION_AND_SETUP.md](docs/INSTALLATION_AND_SETUP.md)** | Complete installation, environment, and troubleshooting runbook |
| **[docs/POSTMAN_TESTING_GUIDE.md](docs/POSTMAN_TESTING_GUIDE.md)** | Interactive Postman setup and testing instructions |

---

## 🔮 Known Limitations & Future Roadmap

* **Local Hardware Dependency:** Running LLM inference (`qwen2.5-coder:0.5b`) on CPU requires up to 4GB RAM allocated to Docker. Generation times range between 15–45 seconds depending on hardware capabilities.
* **Model Size Scalability:** Deployments with dedicated GPUs can upgrade `OLLAMA_MODEL` in `.env` to `qwen2.5-coder:7b` or `llama3.1:8b` for enhanced comprehension and generation fidelity.
* **WebSocket Streaming:** Currently, AI tutor responses are returned via standard HTTP POST completion; future milestones can implement Server-Sent Events (SSE) or WebSockets for real-time word-by-word streaming.

---

## 📜 License & Acknowledgments

Developed as part of the **LearnPulse AI LMS Internship Program (Weeks 1–16)**.  
Built with Java 21, Spring Boot, React 19, PostgreSQL, pgvector, and Ollama.
