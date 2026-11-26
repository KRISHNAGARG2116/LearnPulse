# LearnPulse AI LMS — System Architecture & Technical Specifications

> **Milestone / Version:** Week 16 Final Technical Documentation  
> **Target Environment:** Production & Local Containerized Architecture  
> **Status:** Implemented & Verified  

---

## 1. Executive Architectural Overview

LearnPulse AI LMS is an enterprise-grade, AI-powered Learning Management System designed to deliver context-aware assessments, automated document ingestion, adaptive course progression, and multi-role academic administration.

The platform follows a modern, decoupled, multi-tier architecture consisting of:
1. **Frontend Tier:** Single Page Application (SPA) built with React 19, TypeScript, Vite 6, and Tailwind CSS, served via an optimized Nginx 1.27 reverse proxy.
2. **Backend Application Tier:** Stateless REST API service built with Spring Boot 3.2.5 on Java 21, implementing layered domain architecture, Spring Security 6 with JSON Web Tokens (JWT), and Spring AI abstraction.
3. **Database Tier:** PostgreSQL 16 database enhanced with the `pgvector` extension, serving both standard relational entity tables and high-dimensional vector embeddings.
4. **AI & Inference Tier:** Local Ollama runtime hosting language and embedding models (`qwen2.5-coder:0.5b` and `nomic-embed-text:latest`) enabling private, on-premise generative AI and Retrieval-Augmented Generation (RAG).

```mermaid
flowchart TB
    subgraph ClientBrowser ["Client Browser"]
        SPA["React 19 SPA (TypeScript)"]
    end

    subgraph ReverseProxy ["Edge & Static Serving Tier"]
        Nginx["Nginx 1.27 Reverse Proxy (Port 3000 / 80)"]
    end

    subgraph ApplicationTier ["Application Tier (Spring Boot 3.2.5 - Java 21)"]
        SecurityFilter["Spring Security Filter Chain (JWT & RBAC)"]
        Controllers["REST Controllers (Student, Teacher, Admin, AI)"]
        Services["Service Layer (Business Logic & RAG Pipelines)"]
        Repos["Spring Data JPA Repositories"]
        SpringAI["Spring AI Client (ChatClient & EmbeddingClient)"]
    end

    subgraph DataTier ["Data & Inference Tier"]
        Postgres[("PostgreSQL 16 Database\n(learning_assistant_db)")]
        PgVector[("pgvector HNSW Store\n(768-dim embeddings)")]
        OllamaServer["Ollama 0.3.14 Server\n(Port 11434)"]
    end

    SPA -->|HTTP / HTTPS| Nginx
    Nginx -->|Static Assets| SPA
    Nginx -->|/api/* Reverse Proxy| SecurityFilter
    SecurityFilter --> Controllers
    Controllers --> Services
    Services --> Repos
    Services --> SpringAI
    Repos --> Postgres
    SpringAI -->|JDBC Cosine Distance| PgVector
    SpringAI -->|HTTP REST Client| OllamaServer
```

---

## 2. Multi-Tier Layered Architecture

The application enforces strict separation of concerns across physical containers and logical code packages.

### 2.1 Frontend Architecture (React 19 + TypeScript)
The client application is organized under `src/` following a modular, role-oriented structure:
* **`api/`**: Centralized Axios HTTP client (`axios.ts`) configured with base URL routing, Bearer token injection interceptors, and automatic 401 token refresh pipelines.
* **`context/`**: React Context providers (`AuthContext.tsx`) maintaining active session states, decoded token payloads, user roles, and local storage synchronization.
* **`layouts/`**: Responsive application shells (`MainLayout.tsx`, navigation sidebars, and role-based top navigation bars).
* **`pages/`**: Role-segregated view modules:
  * `pages/auth/`: Login, Register, Forgot Password, Reset Password.
  * `pages/student/`: Student Dashboard, Subject Catalog, Chapter List, Quiz Execution, Quiz Results, AI Tutor, PDF Assistant (RAG), Code Explainer, Flashcards, Study Planner, Profile.
  * `pages/teacher/`: Teacher Dashboard, Curriculum Manager, Question Pools, Student Enrollment & Progress tracking, Document & Notes Upload.
  * `pages/admin/`: Admin Dashboard (Analytics & Telemetry), User Directory & Role Assignment, Faculty Verification & Subject Assignment, Content Moderation (Documents & Quizzes).
* **`components/`**: Reusable UI elements (Glassmorphism containers, modals, progress rings, status pills, file dropzones, empty state displays).

### 2.2 Backend Architecture (Spring Boot 3.2.5)
The backend codebase follows standard enterprise Spring conventions under package `com.learnpulse.backend`:
* **Controller Layer (`com.learnpulse.backend.controller`)**: Exposes RESTful endpoints, handles HTTP serialization, enforces `@Valid` payload constraints, and maps API versioning.
* **Service Layer (`com.learnpulse.backend.service`)**: Implements transaction boundaries (`@Transactional`), business rules, domain orchestration, file extraction, quiz grading, and AI pipelines.
* **Repository Layer (`com.learnpulse.backend.repository`)**: Spring Data JPA repositories interfacing with PostgreSQL tables and native SQL queries.
* **Entity Layer (`com.learnpulse.backend.entity`)**: JPA entities mapping relational tables with UUID primary keys, temporal audit timestamps (`created_at`, `updated_at`), and enum constraints.
* **DTO Layer (`com.learnpulse.backend.dto`)**: Strongly-typed request/response data transfer records and classes decoupled from database models.
* **Security & Auth Layer (`com.learnpulse.backend.security`)**: JWT utilities (`JwtProvider`), custom user details service (`CustomUserDetailsService`), authentication filters (`JwtAuthenticationFilter`), and entry point error handlers.
* **AI & Integration Layer (`com.learnpulse.backend.ai` & `config`)**: Prompt assembly (`PromptManager`), structured JSON parsers (`StructuredAiOutputParser`), vector store configuration (`PgVectorStoreConfig`), and model client wrappers.

---

## 3. Authentication, JWT & RBAC Lifecycle

Authentication is completely stateless, relying on signed JSON Web Tokens (JJWT 0.12.5) using HMAC-SHA256 (HS256) or HS384 algorithms.

### 3.1 Role-Based Access Control (RBAC)
The platform defines three distinct roles via `com.learnpulse.backend.entity.Role`:
1. `STUDENT`: Enrolls in subjects, navigates unlocked chapters, takes quizzes, accesses AI tutoring and study planning tools.
2. `TEACHER`: Creates subjects, authors curriculum, uploads lecture documents and notes, generates AI quizzes, monitors student progress. Requires approval by an administrator before gaining full academic access.
3. `ADMIN`: Full platform governance, user lifecycle management (activation, password reset, role modification), faculty approval/rejection, teacher-subject assignment, and AI telemetry monitoring.

### 3.2 Token Flow & Refresh Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as React Frontend
    participant Nginx as Nginx Proxy
    participant Backend as Spring Boot API
    participant DB as PostgreSQL

    User->>Browser: Enters credentials (email, password)
    Browser->>Nginx: POST /api/auth/login
    Nginx->>Backend: Reverse proxy /api/auth/login
    Backend->>DB: Query user by email
    DB-->>Backend: Return User entity & BCrypt hash
    Backend->>Backend: Verify password via PasswordEncoder
    Backend->>Backend: Generate Access Token (15 min) & Refresh Token (7 days)
    Backend-->>Browser: HTTP 200 { accessToken, refreshToken, user }
    Browser->>Browser: Save tokens in localStorage & AuthContext

    Note over Browser,Backend: Subsequent Authenticated Requests
    Browser->>Nginx: GET /api/student/courses (Header: Bearer <accessToken>)
    Nginx->>Backend: Proxy request with Authorization header
    Backend->>Backend: JwtAuthenticationFilter validates token & extracts role
    Backend->>DB: Fetch student courses
    DB-->>Backend: Return courses data
    Backend-->>Browser: HTTP 200 Data payload

    Note over Browser,Backend: Access Token Expiration & Refresh Flow
    Browser->>Nginx: GET /api/student/courses (Expired Token)
    Nginx->>Backend: Proxy request
    Backend-->>Browser: HTTP 401 Unauthorized
    Browser->>Browser: Axios interceptor catches 401
    Browser->>Nginx: POST /api/auth/refresh { refreshToken }
    Nginx->>Backend: Proxy refresh request
    Backend->>Backend: Validate refresh token
    Backend-->>Browser: HTTP 200 { accessToken, refreshToken }
    Browser->>Nginx: Replay original request with new Access Token
    Nginx->>Backend: Proxy replayed request
    Backend-->>Browser: HTTP 200 Data payload
```

---

## 4. Mastery-Based Course Progression Architecture

Course curriculum is organized hierarchically into Subjects, Chapters, and Quizzes:
```
Subject (e.g., Computer Networks)
  ├── Chapter 1: OSI Model & Protocols
  │     └── Chapter 1 Quiz (Passing Score: 80%) [UNLOCKED BY DEFAULT]
  ├── Chapter 2: TCP/IP & Socket Programming
  │     └── Chapter 2 Quiz (Passing Score: 80%) [LOCKED until Quiz 1 Passed]
  └── Final Course Assessment (Passing Score: 75%) [LOCKED until All Chapters Passed]
```

### Server-Enforced Progression Rules
* **Enrollment**: A student must be actively enrolled (`student_enrollments.status = 'ACTIVE'`) to access subject chapters.
* **Sequential Unlocking**: Chapter 1 is unlocked upon enrollment. Chapter $N+1$ unlocks only when the student achieves $\ge 80\%$ on Chapter $N$'s quiz.
* **Final Exam Gate**: The final course assessment unlocks only when all individual chapter quizzes have passing results.
* **Course Completion**: Scoring $\ge 75\%$ on the final assessment updates course mastery to `COMPLETED`.
* **API Security**: `StudentQuizController` and `CourseProgressionService` verify quiz availability on the backend. Attempting to access or submit answers for a locked quiz returns HTTP 403 Forbidden.

---

## 5. Docker Deployment & Container Topology

The entire system is containerized and orchestrated via `docker-compose.yml` on a dedicated bridge network (`learnpulse-network`).

| Container Service | Base Image | Internal Port | Host Port | Memory Limit | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `lmsinternship-frontend` | Nginx 1.27 Alpine | 80 | 3000 | 256 MB | Reverse proxy & static React asset server |
| `lmsinternship-backend` | Eclipse Temurin 21 JRE | 8080 | 8080 | 1536 MB | Spring Boot REST API & RAG ingestion engine |
| `lmsinternship-db` | `pgvector/pgvector:pg16` | 5432 | 5432 | 1024 MB | Relational tables & vector embeddings |
| `lmsinternship-ollama` | `ollama/ollama:0.3.14` | 11434 | 11434 | 4096 MB | Local LLM inference & embedding generation |

### Persistent Storage Volumes
* `postgres_data`: Persists PostgreSQL relational tables and vector indexes.
* `ollama_data`: Persists downloaded LLM model weights (`qwen2.5-coder:0.5b`, `nomic-embed-text:latest`).
* `backend_uploads`: Shared volume mounted at `/app/uploads` persisting uploaded syllabus, lecture notes, and document binaries.

---

## 6. Resilience & Safety Guards

1. **Test Database Isolation**:
   * All automated integration tests run against `learning_assistant_test_db`.
   * Enforced by `TestDatabaseSafetyGuard` and `TestDatabaseSafetyExecutionListener`, failing immediately if any destructive test operation connects to `learning_assistant_db`.
2. **AI Service Fallback**:
   * If the local Ollama instance is unreachable, `AiLlmService` and `AiQuizGenerationService` return structured fallback messages without crashing application threads or throwing unhandled 500 exceptions.
3. **Admin Credential Safety**:
   * `AdminAccountInitializer` preserves existing administrator credentials on startup and rejects empty passwords during fresh installations.
