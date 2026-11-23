# LearnPulse AI LMS: Complete System Architecture & Codebase Inventory Audit

**Audit Date:** November 11, 2026  
**Auditor Roles:** Senior Full-Stack Software Architect, Spring Boot Backend Auditor, React Frontend Architect, API Integration Specialist, QA Lead  
**Audit Scope:** Complete LearnPulse AI-powered Learning Management System (Backend, Frontend, Database, AI Subsystems, Infrastructure)  
**Audit Classification:** STRICT READ-ONLY TECHNICAL AUDIT  

---

## 1. Executive Summary & Audit Mandate

This report provides an exhaustive, evidence-backed architectural and functional inventory of the **LearnPulse AI Learning Management System**. Every finding, metric, and mapping documented herein was derived from direct inspection of the application source code (`src/main/java`, `src/test/java`, `src/pages`, `src/components`, `src/routes`, `src/api`, `src/layouts`) and live runtime verification against running containerized infrastructure.

The primary objective of this audit is to answer the core architectural question: **Is every intended, implemented, user-facing backend capability exposed and fully functional in the frontend, and conversely, does the frontend rely on mock data, missing endpoints, or disconnected state?**

### High-Level Inventory Metrics:
* **Backend REST Controllers:** 24 classes
* **Backend API Endpoints:** 76 distinct endpoints
* **Backend Service Classes:** 29 classes
* **Backend Repositories:** 15 Spring Data JPA repositories
* **Database Entities / Tables:** 16 JPA entities + 1 `vector_store` pgvector table
* **Frontend Routes (`react-router-dom`):** 32 routes
* **Frontend Pages / Views:** 26 page components (including 2 orphan/unrouted pages)
* **Frontend API Client Functions (`lmsApi.ts` + `AuthContext`):** 54 declared functions
* **Endpoint Integration Breakdown:**
  * **CONNECTED:** 27 endpoints (35.5%)
  * **PARTIALLY CONNECTED:** 1 endpoint (1.3%)
  * **BACKEND-ONLY (Unexposed):** 24 endpoints (31.6%)
  * **INTERNAL / INFRASTRUCTURE:** 5 endpoints (6.6%)
  * **FRONTEND-ONLY (Route Mismatch / 404):** 1 function (calls non-existent backend path)

---

## 2. System Architecture Overview

LearnPulse is architected as a modern, decoupled full-stack platform consisting of a Spring Boot REST API service, a React 19 Single-Page Application (SPA) served via Nginx, a PostgreSQL 16 database with `pgvector` similarity search, and a local Ollama Large Language Model (LLM) server.

```
                                  +--------------------------------------------------+
                                  |                 Host Machine                     |
                                  |     Client Browser: http://localhost:3000        |
                                  +-------------------------+------------------------+
                                                            |
                                                 (Port 3000 -> Port 80)
                                                            v
                                  +--------------------------------------------------+
                                  |           Frontend Container (Nginx 1.27)        |
                                  |  - React 19 SPA (Vite, TypeScript, Tailwind)    |
                                  |  - Static Assets, Gzip, Security Headers         |
                                  |  - Reverse Proxy: /api/* -> backend:8080         |
                                  +-------------------------+------------------------+
                                                            |
                                                  (Docker Bridge Network)
                                                  http://backend:8080
                                                            v
                                  +--------------------------------------------------+
                                  |           Backend Container (Spring Boot 3.2.5)  |
                                  |  - Java 21 LTS (Temurin JRE Alpine)              |
                                  |  - Spring Security + JWT Stateless Filter        |
                                  |  - Spring Data JPA + Hibernate                   |
                                  |  - Spring AI + Ollama Integration (RAG)          |
                                  +-------------+-----------------------+------------+
                                                |                       |
                      jdbc:postgresql://db:5432/learning_assistant_db   | http://ollama:11434
                                                v                       v
            +-----------------------------------+---+  +----------------+--------------------+
            |               Database Container      |  |             Ollama Container        |
            |  - PostgreSQL 16.14                   |  |  - Ollama 0.3.14 Local LLM Server    |
            |  - pgvector 0.8.2 Extension           |  |  - nomic-embed-text (Embeddings)    |
            |  - 16 Relational Tables + Vector Store|  |  - qwen2.5-coder:0.5b (Inference)   |
            +---------------------------------------+  +-------------------------------------+
```

---

## 3. Backend Inventory & Controller Directory

The backend source code is located under `src/main/java/com/learnpulse/backend/`. Across 24 REST controller classes, exactly **76 unique endpoints** were discovered.

### 3.1 Controller Summary Table

| Controller Class | Package Path | Endpoints | Primary Responsibility |
| :--- | :--- | :--- | :--- |
| `AdminAnalyticsController` | `controller/AdminAnalyticsController.java` | 5 | Platform metrics, user activity, course breakdown, AI telemetry |
| `AdminContentModerationController` | `controller/AdminContentModerationController.java` | 8 | Teacher verifications, document active toggle, quiz moderation |
| `AdminEnrollmentController` | `controller/AdminEnrollmentController.java` | 3 | Admin assignment/removal of teachers to academic subjects |
| `AdminSecurityTestController` | `controller/AdminSecurityTestController.java` | 1 | RBAC security boundary probe for ADMIN role |
| `AdminUserController` | `controller/AdminUserController.java` | 7 | User directory, user detail, role mutation, password reset, deactivation |
| `AiChatController` | `controller/AiChatController.java` | 2 | Academic AI Tutor chat conversation & history retrieval |
| `AiFeaturesController` | `controller/AiFeaturesController.java` | 4 | Summarization, Code Explanation, Study Planning, Flashcards |
| `AiQuizController` | `controller/AiQuizController.java` | 1 | AI-grounded quiz generation and persistence |
| `AuthController` | `controller/AuthController.java` | 5 | Register, Login, Refresh Token, Forgot Password, Reset Password |
| `BaseStatusController` | `controller/BaseStatusController.java` | 1 | Infrastructure health, database connectivity, pgvector check |
| `ChapterController` | `controller/ChapterController.java` | 5 | CRUD operations for subject chapters |
| `DocumentDownloadController` | `controller/DocumentDownloadController.java` | 4 | Document metadata, file downloading, binary streaming |
| `DocumentRagController` | `controller/DocumentRagController.java` | 1 | Document-grounded RAG question answering |
| `StudentEnrollmentController` | `controller/StudentEnrollmentController.java` | 2 | Enrolled subjects listing, student enrollment history |
| `StudentProfileController` | `controller/StudentProfileController.java` | 2 | Student profile retrieval and updating |
| `StudentProgressionController` | `controller/StudentProgressionController.java` | 1 | Sequential chapter unlocking and course progression state |
| `StudentQuizController` | `controller/StudentQuizController.java` | 6 | Quizzes discovery, quiz delivery, answer reveal, submit, progress |
| `StudentSecurityTestController` | `controller/StudentSecurityTestController.java` | 1 | RBAC security boundary probe for STUDENT role |
| `SubjectController` | `controller/SubjectController.java` | 5 | CRUD operations for academic subjects |
| `TeacherDocumentUploadController` | `controller/TeacherDocumentUploadController.java` | 2 | Educational document upload (PDF/DOCX) & lecture note upload |
| `TeacherEnrollmentController` | `controller/TeacherEnrollmentController.java` | 5 | Assigned subjects, enrolled students, enroll/unenroll, student picker |
| `TeacherProfileController` | `controller/TeacherProfileController.java` | 2 | Teacher profile retrieval and updating |
| `TeacherQuizController` | `controller/TeacherQuizController.java` | 2 | Manual quiz creation with nested questions, quiz publishing |
| `TeacherSecurityTestController` | `controller/TeacherSecurityTestController.java` | 1 | RBAC security boundary probe for TEACHER role |

---

## 4. Complete Backend Endpoint Inventory (76 Endpoints)

Below is the complete, verified list of all 76 backend endpoints, including their HTTP verb, URL path, controller, service layer delegation, required authorization, and OpenAPI summary:

```
[VERB]   [ENDPOINT ROUTE]                                     [CONTROLLER]                      [SERVICE CALLED]              [AUTH / ROLE]
---------------------------------------------------------------------------------------------------------------------------------------------
1.  GET    /api/admin/analytics/summary                       AdminAnalyticsController          AdminAnalyticsService         hasRole('ADMIN')
2.  GET    /api/admin/analytics/user-activity                 AdminAnalyticsController          AdminAnalyticsService         hasRole('ADMIN')
3.  GET    /api/admin/analytics/course-activity               AdminAnalyticsController          AdminAnalyticsService         hasRole('ADMIN')
4.  GET    /api/admin/analytics/ai-usage                      AdminAnalyticsController          AiTelemetryService            hasRole('ADMIN')
5.  GET    /api/admin/analytics/ai-telemetry                  AdminAnalyticsController          AiTelemetryService            hasRole('ADMIN')
6.  GET    /api/admin/teachers                                AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
7.  GET    /api/admin/teachers/pending                        AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
8.  POST   /api/admin/teachers/{id}/approve                   AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
9.  POST   /api/admin/teachers/{id}/reject                    AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
10. GET    /api/admin/content/documents                       AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
11. PATCH  /api/admin/content/documents/{id}/status           AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
12. GET    /api/admin/content/quizzes                         AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
13. PATCH  /api/admin/content/quizzes/{id}/status             AdminContentModerationController  AdminContentModerationService hasRole('ADMIN')
14. POST   /api/admin/subjects/{subjectId}/teachers           AdminEnrollmentController         EnrollmentService             hasRole('ADMIN')
15. DELETE /api/admin/subjects/{subjectId}/teachers/{teacherId} AdminEnrollmentController      EnrollmentService             hasRole('ADMIN')
16. GET    /api/admin/subjects/{subjectId}/teachers           AdminEnrollmentController         EnrollmentService             hasAnyRole('ADMIN', 'TEACHER')
17. GET    /api/admin/test                                    AdminSecurityTestController       None (Direct Principal)      hasRole('ADMIN')
18. GET    /api/admin/users                                   AdminUserController               AdminUserService              hasRole('ADMIN')
19. GET    /api/admin/users/{id}                              AdminUserController               AdminUserService              hasRole('ADMIN')
20. PATCH  /api/admin/users/{id}                              AdminUserController               AdminUserService              hasRole('ADMIN')
21. PATCH  /api/admin/users/{id}/role                         AdminUserController               AdminUserService              hasRole('ADMIN')
22. POST   /api/admin/users/{id}/password-reset               AdminUserController               AdminUserService              hasRole('ADMIN')
23. PATCH  /api/admin/users/{id}/deactivate                   AdminUserController               AdminUserService              hasRole('ADMIN')
24. PATCH  /api/admin/users/{id}/reactivate                   AdminUserController               AdminUserService              hasRole('ADMIN')
25. POST   /api/ai/chat                                       AiChatController                  AiLlmService                  hasRole('STUDENT')
26. GET    /api/ai/chat/history                               AiChatController                  AiLlmService                  hasRole('STUDENT')
27. POST   /api/ai/summarize                                  AiFeaturesController              DocumentSummarizationService  hasRole('STUDENT')
28. POST   /api/ai/explain-code                               AiFeaturesController              CodeExplanationService        hasRole('STUDENT')
29. POST   /api/ai/study-plan                                 AiFeaturesController              StudyPlanService              hasRole('STUDENT')
30. POST   /api/ai/flashcards                                 AiFeaturesController              FlashcardGenerationService    hasRole('STUDENT')
31. POST   /api/ai/generate-quiz                              AiQuizController                  AiQuizGenerationService       hasAnyRole('TEACHER', 'ADMIN')
32. POST   /api/auth/register                                 AuthController                    AuthService                   permitAll()
33. POST   /api/auth/login                                    AuthController                    AuthService                   permitAll()
34. POST   /api/auth/refresh                                  AuthController                    AuthService                   permitAll()
35. POST   /api/auth/forgot-password                          AuthController                    AuthService                   permitAll()
36. POST   /api/auth/reset-password                           AuthController                    AuthService                   permitAll()
37. GET    /api/v1/status                                     BaseStatusController              BaseStatusService             permitAll()
38. POST   /api/subjects/{subjectId}/chapters                 ChapterController                 ChapterService                hasAnyRole('ADMIN', 'TEACHER')
39. GET    /api/subjects/{subjectId}/chapters                 ChapterController                 ChapterService                Authenticated (Enrollment checked)
40. GET    /api/chapters/{id}                                 ChapterController                 ChapterService                Authenticated
41. PUT    /api/chapters/{id}                                 ChapterController                 ChapterService                hasAnyRole('ADMIN', 'TEACHER')
42. DELETE /api/chapters/{id}                                 ChapterController                 ChapterService                hasAnyRole('ADMIN', 'TEACHER')
43. GET    /api/documents                                     DocumentDownloadController        DocumentService               Authenticated
44. GET    /api/documents/{documentId}                        DocumentDownloadController        DocumentService               Authenticated
45. GET    /api/documents/{documentId}/download               DocumentDownloadController        DocumentService               Authenticated
46. GET    /api/documents/{documentId}/stream                 DocumentDownloadController        DocumentService               Authenticated
47. POST   /api/ai/ask-document                               DocumentRagController             DocumentRagService            hasRole('STUDENT')
48. GET    /api/student/enrollment/subjects                   StudentEnrollmentController       EnrollmentService             hasRole('STUDENT')
49. GET    /api/student/enrollment                            StudentEnrollmentController       EnrollmentService             hasRole('STUDENT')
50. GET    /api/student/profile                               StudentProfileController          StudentService                hasRole('STUDENT')
51. PUT    /api/student/profile                               StudentProfileController          StudentService                hasRole('STUDENT')
52. GET    /api/student/courses/{subjectId}/progression       StudentProgressionController      CourseProgressionService      hasRole('STUDENT')
53. GET    /api/quizzes                                       StudentQuizController             QuizService                   Authenticated
54. GET    /api/quizzes/{id}                                  StudentQuizController             QuizService                   Authenticated
55. POST   /api/quizzes/{quizId}/questions/{questionId}/reveal StudentQuizController             QuizService                   Authenticated (Student)
56. POST   /api/quizzes/submit                                StudentQuizController             QuizGradingService            Authenticated (Student)
57. GET    /api/quizzes/result/{id}                           StudentQuizController             QuizGradingService            Authenticated
58. GET    /api/student/progress                              StudentQuizController             QuizGradingService            Authenticated (Student)
59. GET    /api/student/test                                  StudentSecurityTestController     None (Direct Principal)      hasRole('STUDENT')
60. POST   /api/subjects                                      SubjectController                 SubjectService                hasAnyRole('ADMIN', 'TEACHER')
61. GET    /api/subjects                                      SubjectController                 SubjectService                Authenticated
62. GET    /api/subjects/{id}                                 SubjectController                 SubjectService                Authenticated
63. PUT    /api/subjects/{id}                                 SubjectController                 SubjectService                hasAnyRole('ADMIN', 'TEACHER')
64. DELETE /api/subjects/{id}                                 SubjectController                 SubjectService                hasAnyRole('ADMIN', 'TEACHER')
65. POST   /api/teacher/upload-pdf                            TeacherDocumentUploadController   DocumentService               hasAnyRole('TEACHER', 'ADMIN')
66. POST   /api/teacher/upload-note                           TeacherDocumentUploadController   NotesService                  hasAnyRole('TEACHER', 'ADMIN')
67. GET    /api/teacher/enrollment/subjects                   TeacherEnrollmentController       EnrollmentService             hasAnyRole('TEACHER', 'ADMIN')
68. GET    /api/teacher/enrollment/subjects/{subjectId}/students TeacherEnrollmentController   EnrollmentService             hasAnyRole('TEACHER', 'ADMIN')
69. POST   /api/teacher/enrollment/subjects/{subjectId}/students TeacherEnrollmentController   EnrollmentService             hasAnyRole('TEACHER', 'ADMIN')
70. DELETE /api/teacher/enrollment/subjects/{subjectId}/students/{studentId} TeacherEnrollmentController EnrollmentService     hasAnyRole('TEACHER', 'ADMIN')
71. GET    /api/teacher/enrollment/students                   TeacherEnrollmentController       EnrollmentService             hasAnyRole('TEACHER', 'ADMIN')
72. GET    /api/teacher/profile                               TeacherProfileController          TeacherService                hasAnyRole('TEACHER', 'ADMIN')
73. PUT    /api/teacher/profile                               TeacherProfileController          TeacherService                hasAnyRole('TEACHER', 'ADMIN')
74. POST   /api/teacher/create-quiz                           TeacherQuizController             QuizService                   hasAnyRole('TEACHER', 'ADMIN')
75. POST   /api/teacher/quizzes/{id}/publish                  TeacherQuizController             QuizService                   hasAnyRole('TEACHER', 'ADMIN')
76. GET    /api/teacher/test                                  TeacherSecurityTestController     None (Direct Principal)      hasAnyRole('TEACHER', 'ADMIN')
```

---

## 5. Frontend Inventory & Architecture

The frontend is built with React 19, TypeScript, Tailwind CSS, and Vite. Routing is managed by `react-router-dom` v6 with route-level code splitting using `React.lazy()` and `Suspense`.

### 5.1 Route Directory (`src/routes/index.tsx`)

| Category | Frontend Path | Component Rendered | Code Splitting | Access Guard |
| :--- | :--- | :--- | :--- | :--- |
| **Public** | `/login` | `LoginPage` | Eager | Public |
| **Public** | `/register` | `RegisterPage` | Eager | Public |
| **Public** | `/404` | `NotFoundPage` | Eager | Public |
| **Public** | `/403` | `ForbiddenPage` | Eager | Public |
| **Public** | `/` | Navigate to `/login` | Eager | Public |
| **Public** | `*` | Navigate to `/404` | Eager | Public |
| **Student** | `/student/dashboard` | `StudentDashboardPage` | Lazy (`React.lazy`) | `ROLE_STUDENT` |
| **Student** | `/student/subjects` | `StudentSubjectCatalogPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/subjects/:subjectId/chapters` | `StudentChapterListPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/chapters/:chapterId/materials` | `StudentMaterialViewerPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/quiz/:quizId` | `StudentQuizExecutionPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/quiz/result/:resultId` | `StudentQuizResultPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/progress` | `StudentProgressPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/practice` | `StudentSubjectCatalogPage` *(Alias)* | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/results` | `StudentProgressPage` *(Alias)* | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/tutor` | `StudentAiTutorPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/pdf-assistant` | `StudentPdfAssistantPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/flashcards` | `StudentFlashcardsPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/study-plan` | `StudentStudyPlannerPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/code-explainer` | `StudentCodeExplainerPage` | Lazy | `ROLE_STUDENT` |
| **Student** | `/student/profile` | `StudentProfilePage` | Lazy | `ROLE_STUDENT` |
| **Teacher** | `/teacher/dashboard` | `TeacherDashboardPage` | Lazy | `ROLE_TEACHER`, `ROLE_ADMIN` |
| **Teacher** | `/teacher/questions` | `TeacherQuestionsPage` | Lazy | `ROLE_TEACHER`, `ROLE_ADMIN` |
| **Teacher** | `/teacher/content` | `TeacherDashboardPage` *(Duplicate)* | Lazy | `ROLE_TEACHER`, `ROLE_ADMIN` |
| **Teacher** | `/teacher/students` | `TeacherStudentsPage` | Lazy | `ROLE_TEACHER`, `ROLE_ADMIN` |
| **Teacher** | `/teacher/profile` | `StudentProfilePage` *(Reused)* | Lazy | `ROLE_TEACHER`, `ROLE_ADMIN` |
| **Admin** | `/admin/dashboard` | `AdminDashboardPage` | Lazy | `ROLE_ADMIN` |
| **Admin** | `/admin/users` | `AdminUsersPage` | Lazy | `ROLE_ADMIN` |
| **Admin** | `/admin/teachers` | `AdminTeachersPage` | Lazy | `ROLE_ADMIN` |
| **Admin** | `/admin/students` | `AdminUsersPage` *(Alias)* | Lazy | `ROLE_ADMIN` |
| **Admin** | `/admin/content-moderation` | `AdminContentModerationPage` | Lazy | `ROLE_ADMIN` |
| **Admin** | `/admin/system-settings` | `AdminContentModerationPage` *(Alias)* | Lazy | `ROLE_ADMIN` |

### 5.2 Navigation & Sidebar Layout (`src/layouts/MainLayout.tsx`)
The responsive sidebar renders role-specific workspaces driven by `user.role` from `useAuth()`:
* **Student Workspace:** Dashboard, AI Tutor, PDF Assistant, Flashcards, Study Planner, Code Explainer, Practice (`/student/practice`), My Results (`/student/results`), Profile (`/student/profile`).
* **Teacher Workspace:** Dashboard (`/teacher/dashboard`), Questions (`/teacher/questions`), Content (`/teacher/content`), Students (`/teacher/students`), Profile (`/teacher/profile`).
* **Admin Workspace:** Dashboard (`/admin/dashboard`), User Directory (`/admin/users`), Teacher Verification (`/admin/teachers`), Content Moderation (`/admin/content-moderation`).

---

## 6. Database Entities & Persistence Model

The PostgreSQL 16 database consists of 16 relational JPA tables and 1 vector extension table.

| Entity Class | Database Table | Key Attributes | Functional Role |
| :--- | :--- | :--- | :--- |
| `User` | `users` | `id` (UUID), `email`, `password` (BCrypt), `role`, `enabled`, timestamps | System authentication and RBAC |
| `UserProfile` | `user_profiles` | `id`, `user_id`, `bio`, `qualification`, `grade_level`, `teacher_verification_status` | Extended faculty and student profile metadata |
| `Subject` | `subjects` | `id`, `name`, `code` (Unique), `description`, timestamps | Academic course/curriculum container |
| `Chapter` | `chapters` | `id`, `subject_id`, `title`, `chapter_number`, `description` | Hierarchical curriculum unit |
| `TeacherSubject` | `teacher_subjects` | `id`, `teacher_id`, `subject_id`, `assigned_at` | Faculty-subject assignment junction |
| `StudentEnrollment` | `student_enrollments` | `id`, `student_id`, `subject_id`, `teacher_id`, `status` (`ACTIVE`/`INACTIVE`), timestamps | Student course admission tracking |
| `UploadedDocument` | `uploaded_documents` | `id`, `original_file_name`, `stored_file_name`, `file_type`, `file_size`, `content_type`, `active`, `processed` | Metadata for uploaded PDF/DOCX files |
| `Notes` | `notes` | `id`, `title`, `content`, `subject_id`, `chapter_id`, `teacher_id`, `document_id` | Teacher lecture note entity (**No UI representation**) |
| `Quiz` | `quizzes` | `id`, `title`, `description`, `subject_id`, `chapter_id`, `passing_score`, `quiz_type`, `status` (`DRAFT`/`PUBLISHED`), `active` | Assessment tests |
| `Question` | `questions` | `id`, `quiz_id`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_answer`, `explanation`, `marks`, `question_source` | Multiple-choice quiz questions |
| `StudentQuizResult` | `student_quiz_results` | `id`, `student_id`, `quiz_id`, `score`, `total_questions`, `percentage`, `is_passed`, `attempted_at` | Historical exam attempts and grades |
| `AiChatHistory` | `ai_chat_history` | `id`, `user_id`, `conversation_id`, `role` (`USER`/`ASSISTANT`), `content`, `created_at` | Persistent conversation history for AI Tutor |
| `AiTelemetryRecord` | `ai_telemetry_records` | `id`, `operation_type`, `prompt_tokens`, `completion_tokens`, `latency_ms`, `estimated_cost_usd`, `model`, `success` | Operational auditing of LLM requests |
| `PasswordResetToken` | `password_reset_tokens` | `id`, `token` (Unique), `user_id`, `expiry_date`, `used` | Cryptographic password reset tokens |
| `InfrastructureCheckEntity`| `infrastructure_check` | `id`, `check_name`, `check_timestamp`, `status` | Boot check database heartbeat entity |
| *Vector Store* | `vector_store` | `id`, `content`, `metadata` (JSONB), `embedding` (`vector(768)`) | pgvector chunk embeddings for RAG retrieval |

---

## 7. AI Subsystem Architecture & Integrations

LearnPulse incorporates a hybrid RAG (Retrieval-Augmented Generation) pipeline and local LLM microservice powered by Spring AI and containerized Ollama.

### 7.1 Implemented AI Capabilities:
1. **Academic AI Tutor (`POST /api/ai/chat`)**: Context-aware educational assistant. Maintains persistent conversational history in `ai_chat_history` and filters queries to academic subjects.
2. **Document-Grounded RAG Assistant (`POST /api/ai/ask-document`)**: Ingests uploaded PDF lecture materials via Apache PDFBox, splits text into overlapping chunks via `DocumentChunkingService`, indexes 768-dimensional embeddings via `nomic-embed-text` into `vector_store`, and performs cosine similarity vector search to ground answers with source citations.
3. **AI Quiz Generator (`POST /api/ai/generate-quiz`)**: Extracts text from teacher-uploaded documents and generates structured JSON multiple-choice questions matching Bloom's taxonomy difficulty levels (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`). Atomically persists the quiz and its questions in PostgreSQL.
4. **Code Explainer (`POST /api/ai/explain-code`)**: Analyzes static source code snippets across languages (Java, Python, C++, etc.), returning time/space complexity analysis, algorithmic approach, and optimization advice.
5. **Study Planner (`POST /api/ai/study-plan`)**: Generates tailored multi-day study schedules based on target exam dates, enrolled subjects, and available hours per day.
6. **Flashcard Generator (`POST /api/ai/flashcards`)**: Dynamically extracts atomic concept pairs (front question / back answer) from curriculum topics.
7. **Document Summarization (`POST /api/ai/summarize`)**: Synthesizes key takeaways from document text (**Backend implemented; UI missing**).
8. **AI Telemetry & Auditing**: Every LLM request logs token usage, latency in milliseconds, estimated cost, and model names into `AiTelemetryRecord`, surfaced on the Admin Dashboard.

---

## 8. Summary of System Alignment Findings

While the platform boasts robust containerization, clean architecture, and 100% compilation across both Java and TypeScript, the alignment audit reveals that **the backend has outpaced the frontend in several key areas**:

1. **Course Progression & Gating is Backend-Only:** The backend enforces chapter prerequisite passing rules, but the frontend lacks progression visual indicators, causing confusing 403 errors when students attempt subsequent chapter quizzes.
2. **Frontend-Only Broken Endpoint:** The teacher student enrollment page calls `/teacher/enrollment/subjects/${subjectId}/available-students` which returns a 404 error, preventing teachers from adding new students to courses.
3. **Missing Administrative Subject & Faculty Assignment UI:** Admins have no frontend screens to assign teachers to subjects or create new academic departments, despite complete backend controller and service support.
4. **Self-Service Password Reset Missing:** Users cannot request password resets or submit reset tokens through the frontend.
5. **Orphan Pages & Redundant Routing:** Two obsolete student pages exist outside the router, while the Teacher navigation duplicates the Dashboard link under "Content" and reuses the Student Profile view for faculty accounts.
