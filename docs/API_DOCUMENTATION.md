# LearnPulse AI LMS — REST API Documentation & Specification

> **Specification Version:** 1.0.0 (Week 16 Implementation Baseline)  
> **Base URL:** `http://localhost:8080` (Direct) or `http://localhost:3000/api` (Nginx Proxy)  
> **Authentication Header:** `Authorization: Bearer <JWT_ACCESS_TOKEN>`  
> **Standard Response Wrapper:** All responses adhere to the standard envelope schema:
> ```json
> {
>   "status": "success" | "error",
>   "message": "Human-readable status summary",
>   "data": { ... } | [ ... ] | null,
>   "timestamp": "2026-11-25T15:30:00.000Z",
>   "errors": [ "Error detail" ] | null
> }
> ```

---

## 1. Authentication & Account Management

### 1.1 Register User
* **Method & URI:** `POST /api/auth/register`
* **Access Control:** Public (No authentication required)
* **Purpose:** Registers a new `STUDENT` or `TEACHER` account. `ADMIN` role creation is strictly forbidden.
* **Request Headers:** `Content-Type: application/json`
* **Request Body:**
  ```json
  {
    "email": "student.jane@learnpulse.ai",
    "password": "StrongPassword123!",
    "role": "STUDENT",
    "firstName": "Jane",
    "lastName": "Doe",
    "department": "Computer Science",
    "enrollmentNumber": "CS2026-0042"
  }
  ```
* **Validation Rules:**
  * `email`: Valid email format, non-blank, case-insensitive unique constraint.
  * `password`: Minimum 8 characters, non-blank.
  * `role`: Must be `STUDENT` or `TEACHER`. Supplying `ADMIN` returns `400 Bad Request`.
  * `firstName`, `lastName`: Required non-blank strings.
* **Success Response (HTTP 201 Created):**
  ```json
  {
    "status": "success",
    "message": "User registered successfully",
    "data": {
      "id": "c3b88b42-4f32-4752-a5d6-ec23fa0f12a1",
      "email": "student.jane@learnpulse.ai",
      "role": "STUDENT",
      "firstName": "Jane",
      "lastName": "Doe"
    }
  }
  ```
* **Error Responses:**
  * `400 Bad Request`: Email already registered, invalid role, or validation failure.

---

### 1.2 User Login
* **Method & URI:** `POST /api/auth/login`
* **Access Control:** Public
* **Purpose:** Authenticates user credentials and issues short-lived Access and Refresh JWT tokens.
* **Request Body:**
  ```json
  {
    "email": "admin@learnpulse.ai",
    "password": "UserPasswordHere"
  }
  ```
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "message": "Authentication successful",
    "data": {
      "accessToken": "eyJhbGciOiJIUzM4NCJ9...",
      "refreshToken": "eyJhbGciOiJIUzM4NCJ9...",
      "tokenType": "Bearer",
      "expiresInMs": 900000,
      "userId": "ed3d18ed-54b9-421b-a917-f22b966bc81d",
      "email": "admin@learnpulse.ai",
      "role": "ADMIN",
      "firstName": "System",
      "lastName": "Administrator"
    }
  }
  ```
* **Error Responses:**
  * `401 Unauthorized`: Invalid email or password, or account deactivated.

---

### 1.3 Refresh Access Token
* **Method & URI:** `POST /api/auth/refresh`
* **Access Control:** Public (Valid Refresh Token required in body)
* **Purpose:** Rotates and issues a new access token without requiring re-entry of credentials.
* **Request Body:**
  ```json
  {
    "refreshToken": "eyJhbGciOiJIUzM4NCJ9..."
  }
  ```
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "message": "Token refreshed successfully",
    "data": {
      "accessToken": "eyJhbGciOiJIUzM4NCJ9...",
      "refreshToken": "eyJhbGciOiJIUzM4NCJ9...",
      "tokenType": "Bearer",
      "expiresInMs": 900000
    }
  }
  ```
* **Error Responses:**
  * `401 Unauthorized`: Expired or signature-tampered refresh token.

---

### 1.4 Self-Service Password Reset
* **Forgot Password:** `POST /api/auth/forgot-password`
  * Body: `{"email": "user@learnpulse.ai"}`
  * Returns: HTTP 200 with confirmation message and token validity (expires in 1 hour).
* **Reset Password:** `POST /api/auth/reset-password`
  * Body: `{"token": "uuid-token-string", "newPassword": "NewStrongPassword123!"}`
  * Returns: HTTP 200 when password hash is successfully updated.

---

## 2. Curriculum & Academic Structure

### 2.1 Subjects Management
* **List All Subjects:** `GET /api/subjects` (Authenticated: Any Role)
  * Returns: Array of subject DTOs (`id`, `code`, `name`, `description`).
* **Get Subject by ID:** `GET /api/subjects/{id}` (Authenticated: Any Role)
* **Create Subject:** `POST /api/subjects` (Roles: `ADMIN`, `TEACHER`)
  * Body: `{"code": "CS301", "name": "Operating Systems", "description": "Kernel architecture and processes"}`
* **Update Subject:** `PUT /api/subjects/{id}` (Roles: `ADMIN`, `TEACHER`)
* **Delete Subject:** `DELETE /api/subjects/{id}` (Role: `ADMIN`)

### 2.2 Chapters Management
* **List Subject Chapters:** `GET /api/subjects/{subjectId}/chapters` (Authenticated: Any Role)
  * Returns: Ordered list of chapters by `chapterNumber`.
* **Create Chapter:** `POST /api/subjects/{subjectId}/chapters` (Roles: `ADMIN`, `TEACHER`)
  * Body: `{"title": "Process Synchronization", "chapterNumber": 2, "description": "Semaphores and Mutexes"}`
* **Update Chapter:** `PUT /api/chapters/{id}` (Roles: `ADMIN`, `TEACHER`)
* **Delete Chapter:** `DELETE /api/chapters/{id}` (Roles: `ADMIN`, `TEACHER`)

---

## 3. Student Progression & Enrollments

### 3.1 Course Progression Status
* **Method & URI:** `GET /api/student/courses/{subjectId}/progression`
* **Access Control:** `STUDENT`
* **Purpose:** Calculates mastery-based unlocking for the enrolled student.
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "subjectId": "0ccf20af-660f-42c6-bad9-16e24f5fae05",
      "subjectName": "Operating Systems",
      "completionPercentage": 50.0,
      "courseCompleted": false,
      "chapters": [
        {
          "chapterId": "bf78edc0-8a4c-4c35-a5c5-e546a2585572",
          "chapterNumber": 1,
          "title": "Introduction to Kernels",
          "unlocked": true,
          "completed": true,
          "quizScore": 90.0,
          "quizId": "quiz-uuid-1"
        },
        {
          "chapterId": "c812d4a1-7711-4b19-90cb-42a1f0a991b1",
          "chapterNumber": 2,
          "title": "Process Scheduling",
          "unlocked": true,
          "completed": false,
          "quizScore": null,
          "quizId": "quiz-uuid-2"
        }
      ],
      "finalQuizUnlocked": false,
      "finalQuizId": "final-quiz-uuid"
    }
  }
  ```

### 3.2 Student Enrollment Endpoints
* **Get My Enrollments:** `GET /api/student/enrollments` (Role: `STUDENT`)
* **Enroll in Subject:** `POST /api/student/enrollments/{subjectId}` (Role: `STUDENT`)
* **Check Subject Enrollment:** `GET /api/student/enrollments/subjects/{subjectId}` (Role: `STUDENT`)

---

## 4. Assessment & Quiz Engine

### 4.1 Student Quiz Execution
* **List Accessible Quizzes:** `GET /api/quizzes` (Role: `STUDENT`)
  * Returns list of quizzes with `isLocked` flags based on chapter progression.
* **Get Quiz by ID:** `GET /api/quizzes/{id}` (Role: `STUDENT`)
  * Enforces unlocking: if locked, returns `403 Forbidden`.
  * Returns question items with options A, B, C, D (suppressing correct answers).
* **Reveal Answer:** `POST /api/quizzes/{quizId}/questions/{questionId}/reveal` (Role: `STUDENT`)
  * Returns correct option and detailed educational explanation.
* **Submit Assessment:** `POST /api/quizzes/submit` (Role: `STUDENT`)
  * Request Body:
    ```json
    {
      "quizId": "quiz-uuid",
      "answers": [
        { "questionId": "q1-uuid", "selectedOption": "B" },
        { "questionId": "q2-uuid", "selectedOption": "A" }
      ]
    }
    ```
  * Success Response (HTTP 200 OK):
    ```json
    {
      "status": "success",
      "data": {
        "resultId": "res-uuid",
        "quizId": "quiz-uuid",
        "score": 85.0,
        "totalQuestions": 10,
        "correctAnswers": 8,
        "passed": true,
        "passingThreshold": 80.0
      }
    }
    ```
* **Get Quiz Result Details:** `GET /api/quizzes/result/{id}` (Role: `STUDENT`)
* **Overall Student Performance:** `GET /api/student/progress` (Role: `STUDENT`)

### 4.2 Teacher Assessment Management
* **List Teacher Quizzes:** `GET /api/teacher/quizzes` (Roles: `TEACHER`, `ADMIN`)
* **Create Quiz Manually:** `POST /api/teacher/quizzes` (Roles: `TEACHER`, `ADMIN`)
* **Update Quiz Details:** `PUT /api/teacher/quizzes/{id}` (Roles: `TEACHER`, `ADMIN`)
* **Toggle Publish Status:** `PATCH /api/teacher/quizzes/{id}/status` (Roles: `TEACHER`, `ADMIN`)
* **Add Question to Quiz:** `POST /api/teacher/quizzes/{id}/questions` (Roles: `TEACHER`, `ADMIN`)
* **Update Question:** `PUT /api/teacher/questions/{id}` (Roles: `TEACHER`, `ADMIN`)
* **Delete Question:** `DELETE /api/teacher/questions/{id}` (Roles: `TEACHER`, `ADMIN`)

---

## 5. Document Management & Ingestion

### 5.1 Teacher Document Upload & Text Extraction
* **Upload Educational Document:** `POST /api/teacher/upload-pdf`
  * Access Control: `TEACHER`, `ADMIN`
  * Content-Type: `multipart/form-data`
  * Form Parameters:
    * `file`: MultipartFile (PDF, DOC, DOCX, TXT — max 20MB)
    * `subjectId`: UUID (optional)
    * `chapterId`: UUID (optional)
    * `title`: String
  * Processing Flow:
    1. Validates MIME type and size limit.
    2. Saves binary to `/app/uploads`.
    3. Executes Apache Tika / PDFBox extraction.
    4. Triggers chunking (800 tokens) and embedding generation (`nomic-embed-text:latest`).
    5. Stores 768-dim vectors in `vector_store` with `documentId` metadata.
  * Success Response: HTTP 201 Created with `UploadedDocumentDTO`.

### 5.2 Document Access & Streaming
* **List Active Documents:** `GET /api/documents` (Authenticated)
* **Download Document File:** `GET /api/documents/{documentId}/download` (Authenticated)
* **Stream Document (Inline Preview):** `GET /api/documents/{documentId}/stream` (Authenticated)
  * Returns binary stream with appropriate `Content-Disposition: inline` and `Content-Type`.

---

## 6. Generative AI & RAG Endpoints

### 6.1 Academic AI Tutor (Multi-Turn Chat)
* **Method & URI:** `POST /api/ai/chat`
* **Access Control:** `STUDENT`
* **Request Body:**
  ```json
  {
    "message": "Can you explain binary search trees step by step?",
    "subjectName": "Data Structures",
    "conversationId": "optional-uuid-string"
  }
  ```
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "response": "A Binary Search Tree (BST) is a hierarchical data structure...",
      "conversationId": "5a76986a-...",
      "source": "AI_TUTOR"
    }
  }
  ```

---

### 6.2 Document-Grounded Q&A (RAG)
* **Method & URI:** `POST /api/ai/ask-document`
* **Access Control:** `STUDENT`, `TEACHER`
* **Request Body:**
  ```json
  {
    "documentId": "4cc93a1b-01ca-42c3-9df3-7e9231806b9b",
    "question": "What is the policy for late assignment submissions?"
  }
  ```
* **Processing:**
  1. Computes vector embedding of question using `nomic-embed-text:latest`.
  2. Queries `vector_store` for cosine distance nearest neighbors (`topK=4`, `threshold=0.5`).
  3. Synthesizes strictly grounded answer using `qwen2.5-coder:0.5b`.
* **Success Response:**
  ```json
  {
    "status": "success",
    "data": {
      "answer": "According to Section 3.2, late submissions incur a 10% penalty per day.",
      "grounded": true,
      "sourceChunks": 2
    }
  }
  ```

---

### 6.3 AI Quiz Generation
* **Method & URI:** `POST /api/ai/generate-quiz`
* **Access Control:** `TEACHER`, `ADMIN`
* **Request Body:**
  ```json
  {
    "documentId": "doc-uuid-optional",
    "subjectId": "subj-uuid",
    "chapterId": "chap-uuid-optional",
    "questionCount": 5,
    "difficulty": "INTERMEDIATE",
    "topic": "Process Synchronization",
    "content": "Raw text excerpt to generate from if documentId omitted"
  }
  ```
* **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "success",
    "data": {
      "title": "Process Synchronization Assessment",
      "questions": [
        {
          "questionText": "Which mechanism avoids race conditions using atomic test-and-set?",
          "optionA": "Mutex Lock",
          "optionB": "Shared Pipe",
          "optionC": "Virtual Memory",
          "optionD": "Dangling Pointer",
          "correctAnswer": "A",
          "explanation": "Mutex locks utilize atomic hardware primitives to ensure mutual exclusion.",
          "difficulty": "INTERMEDIATE",
          "marks": 1
        }
      ]
    }
  }
  ```

---

### 6.4 Specialized AI Tools
* **Document Summarization:** `POST /api/ai/summarize` (Body: `{"content": "..."}`)
  * Returns: `{"summary": "...", "keyTakeaways": [...], "keywords": [...]}`
* **Code Explainer:** `POST /api/ai/explain-code` (Body: `{"code": "...", "language": "java"}`)
  * Returns: `{"purpose": "...", "stepByStepLogic": [...], "timeComplexity": "O(N log N)", "spaceComplexity": "O(1)"}`
* **Study Plan Generator:** `POST /api/ai/study-plan`
  * Body: `{"examDate": "2026-12-15", "subjects": ["Math", "Physics"], "availableHoursPerDay": 3.0}`
  * Enforces strict sum-of-hours constraints per day.
* **Flashcards Generator:** `POST /api/ai/flashcards` (Body: `{"content": "...", "cardCount": 10}`)
  * Returns array of question-answer pairs.

---

## 7. System Administration & Governance

### 7.1 Platform Analytics & AI Telemetry
* **Summary Stats:** `GET /api/admin/analytics/summary` (Role: `ADMIN`)
  * Returns total users, active users, breakdown by role, total subjects, quizzes, and documents.
* **User Trends:** `GET /api/admin/analytics/user-activity` (Role: `ADMIN`)
* **Course Activity:** `GET /api/admin/analytics/course-activity` (Role: `ADMIN`)
* **AI Usage Summary:** `GET /api/admin/analytics/ai-usage` (Role: `ADMIN`)
* **AI Telemetry Records:** `GET /api/admin/analytics/ai-telemetry?page=0&size=20` (Role: `ADMIN`)
  * Returns paginated AI execution telemetry with latencies, token counts, and operations.

### 7.2 User Lifecycle Management
* **List Users (Paginated & Filtered):** `GET /api/admin/users?page=0&size=10&role=ALL&status=ALL&search=` (Role: `ADMIN`)
* **Get User Detail:** `GET /api/admin/users/{id}` (Role: `ADMIN`)
* **Update User Profile:** `PATCH /api/admin/users/{id}` (Role: `ADMIN`)
* **Change User Role:** `PATCH /api/admin/users/{id}/role` (Role: `ADMIN`, Body: `{"role": "TEACHER"}`)
* **Deactivate User:** `PATCH /api/admin/users/{id}/deactivate` (Role: `ADMIN`)
* **Reactivate User:** `PATCH /api/admin/users/{id}/reactivate` (Role: `ADMIN`)

### 7.3 Faculty Verification & Content Moderation
* **List Teachers Verification Status:** `GET /api/admin/teachers` (Role: `ADMIN`)
* **List Pending Verification Requests:** `GET /api/admin/teachers/pending` (Role: `ADMIN`)
* **Approve Faculty Account:** `POST /api/admin/teachers/{id}/approve` (Role: `ADMIN`)
* **Reject Faculty Account:** `POST /api/admin/teachers/{id}/reject` (Role: `ADMIN`, Body: `{"reason": "Incomplete documentation"}`)
* **Assign Teacher to Subject:** `POST /api/admin/enrollments/{subjectId}/teachers/{teacherId}` (Role: `ADMIN`)
* **Remove Teacher Assignment:** `DELETE /api/admin/enrollments/{subjectId}/teachers/{teacherId}` (Role: `ADMIN`)
* **Toggle Document Moderation Status:** `PATCH /api/admin/content/documents/{id}/status` (Role: `ADMIN`)
* **Toggle Quiz Moderation Status:** `PATCH /api/admin/content/quizzes/{id}/status` (Role: `ADMIN`)
