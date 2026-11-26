# LearnPulse AI LMS — Postman API Testing & Collection Guide

> **Milestone / Version:** Week 16 Day 92 Technical Artifact  
> **Collection File:** `LMS_API_Collection.postman_collection.json` (Schema v2.1.0)  
> **Environment File:** `LMS_Environment.postman_environment.json`  
> **Target Server:** Spring Boot 3.2.5 (`http://localhost:8080`) or Nginx Proxy (`http://localhost:3000/api`)  

---

## 1. Executive Summary & Deliverables

This testing suite provides an interactive, production-grade Postman collection for verifying, testing, and demonstrating the complete REST API surface of LearnPulse AI LMS.

### Collection Specifications
* **Total Requests:** 64 requests organized into 11 logical folders.
* **Automated Test Coverage:** Embedded `pm.test` assertions for HTTP status codes, envelope schemas (`status: "success"`), data structures, and negative access control.
* **Token Chaining:** Automated token extraction on login scripts dynamically populating `admin_token`, `teacher_token`, and `student_token` in the active environment.
* **Entity Chaining:** Automated extraction of generated UUIDs (`subject_id`, `chapter_id`, `quiz_id`, `question_id`, `result_id`) enabling sequential end-to-end workflows.
* **Safety & Confidentiality:** All passwords, active tokens, and private user credentials use placeholders (`{{admin_password}}`, `{{teacher_password}}`, `{{student_password}}`). Exported JSON files contain zero sensitive secrets.

---

## 2. Postman Collection Organization

The collection is organized into 11 domain folders matching the backend controller architecture:

| Folder Name | Requests Count | Primary Roles | Key Capabilities Tested |
| :--- | :---: | :--- | :--- |
| **1. Authentication** | 9 | Public, All | Registration, Login, Token Refresh, Password Reset, Negative Auth (401) |
| **2. User Management** | 6 | `ADMIN` | Paginated user directory, profile updates, role assignment, RBAC barriers (403) |
| **3. Course Management** | 8 | `ADMIN`, `TEACHER` | Subject CRUD, Chapter ordering, syllabus management |
| **4. Student** | 9 | `STUDENT` | Profile, Subject enrollment, Chapter progression, Saved AI plans/cards |
| **5. Teacher** | 5 | `TEACHER` | Teacher profile, Subject assignment, Enrolled student roster, Notes |
| **6. Admin** | 5 | `ADMIN` | Health check (`/api/v1/status`), Teacher verification, Content moderation |
| **7. Assessment & Quizzes** | 9 | `STUDENT`, `TEACHER` | MCQ creation, publish toggle, quiz execution, instant answer reveal, scoring |
| **8. Document Management** | 2 | `TEACHER`, `STUDENT` | Document catalog, notes listing |
| **9. AI Tutor** | 4 | `STUDENT` | Multi-turn academic chat, code explainer, study planner, flashcards |
| **10. RAG & Doc Q&A** | 2 | `STUDENT`, `TEACHER` | Text summarization, AI MCQ quiz generation from documents |
| **11. Analytics** | 5 | `ADMIN` | Platform summary, user trends, course stats, AI token usage & telemetry logs |
| **Total** | **64** | | |

---

## 3. Step-by-Step Postman Import Instructions

### Step 1: Import Collection & Environment Files
1. Open the Postman Desktop App (or Postman Web).
2. Click **Import** in the top-left corner.
3. Select and import the two delivered files:
   * `LMS_API_Collection.postman_collection.json`
   * `LMS_Environment.postman_environment.json`

### Step 2: Select the Active Environment
1. In the upper-right corner of Postman, locate the Environment dropdown.
2. Select **LearnPulse LMS - Local Environment**.

### Step 3: Configure Environment Credentials
1. Click the **Environment Quick Look** (eye icon) or navigate to **Environments** > **LearnPulse LMS - Local Environment**.
2. Verify `baseUrl` is set to `http://localhost:8080`.
3. Provide your secure passwords for the respective accounts in the **Current Value** column:
   * `admin_password`: Your configured administrator password.
   * `teacher_password`: Password for teacher account `krishnagarg2116@gmail.com`.
   * `student_password`: Password for student account `chrisgergoriginal@gmail.com`.
4. Click **Save**.

---

## 4. Authentication & Dynamic Variable Flow

The collection utilizes Postman test scripts to automatically capture and chain authorization tokens and entity IDs:

```mermaid
sequenceDiagram
    autonumber
    participant Postman as Postman Runner
    participant Auth as POST /api/auth/login
    participant AdminAPI as GET /api/admin/analytics/summary
    participant CourseAPI as POST /api/subjects
    participant QuizAPI as POST /api/teacher/quizzes

    Postman->>Auth: 1. Login Admin (Body: {{admin_email}}, {{admin_password}})
    Auth-->>Postman: HTTP 200 { data: { accessToken: "eyJ..." } }
    Note over Postman: Script sets pm.environment.set("admin_token", accessToken)

    Postman->>AdminAPI: 2. Query Analytics (Header: Bearer {{admin_token}})
    AdminAPI-->>Postman: HTTP 200 OK

    Postman->>CourseAPI: 3. Create Subject (Header: Bearer {{admin_token}})
    CourseAPI-->>Postman: HTTP 201 { data: { id: "subject-uuid" } }
    Note over Postman: Script sets pm.environment.set("subject_id", id)

    Postman->>QuizAPI: 4. Create Quiz for Subject (Body uses {{subject_id}})
    QuizAPI-->>Postman: HTTP 201 { data: { id: "quiz-uuid" } }
    Note over Postman: Script sets pm.environment.set("quiz_id", id)
```

---

## 5. Live Execution Results & Verification Status

A live automated verification run was executed against the running Spring Boot backend (`http://localhost:8080`) to validate the collection definitions and server responses:

| Request Name | Method & Endpoint | Expected Status | Actual Status | Result |
| :--- | :--- | :---: | :---: | :---: |
| **System Health Check** | `GET /api/v1/status` | `200 OK` | `200 OK` | **PASS** |
| **Negative Auth Check** | `GET /api/admin/users` (No Token) | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Invalid Login Check** | `POST /api/auth/login` (Bad Password) | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Admin Authentication** | `POST /api/auth/login` (Admin Credentials) | `200 OK` | `200 OK` | **PASS** |
| **User Directory** | `GET /api/admin/users?page=0&size=10` | `200 OK` | `200 OK` | **PASS** |
| **Analytics Summary** | `GET /api/admin/analytics/summary` | `200 OK` | `200 OK` | **PASS** |
| **User Activity Trends** | `GET /api/admin/analytics/user-activity` | `200 OK` | `200 OK` | **PASS** |
| **Course Activity Stats** | `GET /api/admin/analytics/course-activity` | `200 OK` | `200 OK` | **PASS** |
| **AI Usage Summary** | `GET /api/admin/analytics/ai-usage` | `200 OK` | `200 OK` | **PASS** |
| **AI Telemetry Log** | `GET /api/admin/analytics/ai-telemetry` | `200 OK` | `200 OK` | **PASS** |
| **Faculty Directory** | `GET /api/admin/teachers` | `200 OK` | `200 OK` | **PASS** |
| **Pending Verifications** | `GET /api/admin/teachers/pending` | `200 OK` | `200 OK` | **PASS** |
| **Document Moderation** | `GET /api/admin/content/documents` | `200 OK` | `200 OK` | **PASS** |
| **Quiz Moderation** | `GET /api/admin/content/quizzes` | `200 OK` | `200 OK` | **PASS** |
| **Subject Catalog** | `GET /api/subjects` | `200 OK` | `200 OK` | **PASS** |
| **Active Documents** | `GET /api/documents` | `200 OK` | `200 OK` | **PASS** |
| **Notes Catalog** | `GET /api/notes` | `200 OK` | `200 OK` | **PASS** |
| **Negative RBAC Barrier** | `POST /api/ai/summarize` (Admin Token) | `403 Forbidden` | `403 Forbidden` | **PASS** |
| **Negative RBAC Barrier** | `POST /api/ai/explain-code` (Admin Token) | `403 Forbidden` | `403 Forbidden` | **PASS** |
| **Negative RBAC Barrier** | `POST /api/ai/flashcards` (Admin Token) | `403 Forbidden` | `403 Forbidden` | **PASS** |

### Live Test Metrics
* **Total Executed in Live Suite:** 20 checks
* **Passed:** 20 (100%)
* **Failed:** 0 (0%)

---

## 6. Prerequisites for Unexecuted Endpoints

The remaining 44 requests in the collection cover student and teacher workflows that depend on role-specific session credentials or generated course data:

1. **Student Workflows (`/api/student/*`, `/api/quizzes/*`, `/api/ai/chat`):**
   * **Prerequisite:** Run `Authentication > Login Student` with valid credentials for student `chrisgergoriginal@gmail.com`. The script automatically populates `student_token`.
2. **Teacher Workflows (`/api/teacher/*`):**
   * **Prerequisite:** Run `Authentication > Login Teacher` with valid credentials for teacher `krishnagarg2116@gmail.com`. The script automatically populates `teacher_token`.
3. **Assessment Execution Workflows (`/api/quizzes/{id}`, `/api/quizzes/submit`):**
   * **Prerequisite:** Create a subject and publish a quiz using the `Course Management` and `Assessment and Quizzes` folders.
4. **Document Ingestion (`/api/teacher/upload-pdf`):**
   * **Prerequisite:** Attach a local PDF file in the `Body > form-data` tab for the `file` key in Postman.
