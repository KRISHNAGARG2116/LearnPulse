# LearnPulse AI LMS: Milestone 16.2 Resolution & Verification Report

**Resolution Date:** November 24, 2026  
**Auditor / Engineer:** Senior Full-Stack Software Architect & QA Lead  
**Milestone:** 16.2 — AI Quiz Edit Persistence, Self-Service Password Reset & Admin Faculty-Subject Assignment  
**Target Gaps Resolved:**
- **GAP-03 (P1):** In-Memory AI Quiz Question Editing Disconnected from Persistence — **`VERIFIED FIXED`**
- **GAP-04 (P1):** Self-Service Password Reset Missing in Frontend — **`VERIFIED FIXED`**
- **GAP-05 (P1):** Missing Admin Faculty-Subject Assignment Interface — **`VERIFIED FIXED`**

---

## 1. Executive Summary & Milestone Deliverables

Milestone 16.2 addresses three critical Priority 1 (P1) functional gaps identified in the authoritative LearnPulse audit register. All three gaps were implemented with end-to-end full-stack integration, strict validation invariants, regression testing, and live Docker environment validation.

### Deliverables Summary
1. **GAP-03 (AI Quiz Edit Persistence & Deletion):**
   - **Backend:** Created `UpdateQuestionRequest.java` validation DTO. Added `updateQuestion` and `deleteQuestion` methods to `QuizService.java` with ownership verification, live attempt conflict protection, distinct choices check, and automatic `totalMarks` recalculation. Added `GET /api/teacher/quizzes/{id}`, `PUT /api/teacher/quizzes/{quizId}/questions/{questionId}`, and `DELETE /api/teacher/quizzes/{quizId}/questions/{questionId}` to `TeacherQuizController.java`.
   - **Frontend:** Updated `src/types/lms.ts` and `src/api/lmsApi.ts`. Upgraded `TeacherQuestionsPage.tsx` from memory-only React state to asynchronous database persistence, added question deletion with confirmation dialog, inline notifications, and query parameter quiz loading.
   - **Testing:** Implemented `QuizEditPersistenceTest.java` (6/6 tests passing) and validated against the live container stack.

2. **GAP-04 (Self-Service Password Reset):**
   - **Backend Verification:** Audited existing endpoints in `AuthController.java` (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`) and cryptographic token hashing (URL-safe SHA-256 Base64, 24-hour expiration, single-use enforcement, anti-enumeration protection).
   - **Frontend:** Added "Forgot password?" hyperlink to `LoginPage.tsx`. Created `ForgotPasswordPage.tsx` and `ResetPasswordPage.tsx` with token extraction from query parameters and password strength validation. Registered both public routes in `src/routes/index.tsx`.
   - **Testing:** Executed `AuthPasswordResetTest.java` (6/6 tests passing) and live password reset via container reverse proxy.

3. **GAP-05 (Admin Faculty-Subject Assignment UI):**
   - **Backend Verification:** Audited existing administrative endpoints in `AdminEnrollmentController.java` (`POST /api/admin/subjects/{subjectId}/teachers`, `DELETE /api/admin/subjects/{subjectId}/teachers/{teacherId}`, `GET /api/admin/subjects/{subjectId}/teachers`).
   - **Frontend:** Redesigned `AdminTeachersPage.tsx` into a dual-tab administrative view ("Faculty Verifications" and "Faculty-Subject Assignments"). Added curriculum subject dropdown, assigned teachers list with removal action, and available approved faculty picker with duplicate assignment prevention.
   - **Testing:** Executed `EnrollmentIntegrationTest.java` (13/13 tests passing) and live E2E assignment testing.

---

## 2. Technical Implementation Details by Gap

### 2.1 GAP-03: AI Quiz Question Edit Persistence & Deletion

#### Root Cause Analysis
In `TeacherQuestionsPage.tsx`, when a teacher modified an AI-generated question (question text, options A–D, correct answer, or explanation), the handler `saveEditQuestion()` only updated the client-side React array (`successResponse.questions`). When the teacher subsequently published the quiz, `publishQuiz(quizId)` transitioned the quiz status in PostgreSQL to `PUBLISHED` without persisting any of the question edits. If the teacher refreshed the page or students accessed the quiz, the original unedited AI questions were served. Furthermore, teachers had no mechanism to delete unwanted AI questions from a draft quiz.

#### Backend Implementation
- **DTO Creation:** `src/main/java/com/learnpulse/backend/dto/UpdateQuestionRequest.java`
  - Validated via `@NotBlank` for `questionText`, `optionA`, `optionB`, `optionC`, `optionD`.
  - Enforced correct answer choice format via `@Pattern(regexp = "^[A-D]$")`.
  - Validated marks via `@Min(1)`.
- **Service Layer Enhancements:** `src/main/java/com/learnpulse/backend/service/QuizService.java`
  - `updateQuestion(User requester, UUID quizId, UUID questionId, UpdateQuestionRequest request)`:
    - Verifies question existence and confirms it belongs to the target quiz.
    - Enforces ownership: requester must be the quiz creator or have `ROLE_ADMIN`.
    - Enforces state integrity: blocks modification if the quiz is published and student attempts already exist in `student_quiz_results` (`HttpStatus.BAD_REQUEST`).
    - Validates distinct options invariant: ensures options A, B, C, and D are mutually unique (case-insensitive trim).
    - Recalculates `quiz.totalMarks` dynamically and saves both `Question` and `Quiz` entities.
  - `deleteQuestion(User requester, UUID quizId, UUID questionId)`:
    - Enforces ownership and attempt checks.
    - Prevents empty quizzes: throws error if deleting the only remaining question (`quizzes must contain at least one question`).
    - Recalculates `quiz.totalMarks` and removes the question from PostgreSQL.
  - `publishQuiz(UUID quizId, User requester)`:
    - Added quiz creator ownership check and question presence validation before status transition.
- **Controller Endpoints:** `src/main/java/com/learnpulse/backend/controller/TeacherQuizController.java`
  - `GET /api/teacher/quizzes/{id}`: Loads existing quiz with question entities.
  - `PUT /api/teacher/quizzes/{quizId}/questions/{questionId}`: Updates and persists question edits.
  - `DELETE /api/teacher/quizzes/{quizId}/questions/{questionId}`: Deletes question and updates total marks.

#### Frontend Integration
- **API Client:** [`src/api/lmsApi.ts`](file:///Users/krishnagarg/lms%20internship/src/api/lmsApi.ts)
  - `updateQuizQuestion(quizId, questionId, data)`
  - `deleteQuizQuestion(quizId, questionId)`
  - `getTeacherQuizById(quizId)`
- **UI Component:** [`src/pages/teacher/TeacherQuestionsPage.tsx`](file:///Users/krishnagarg/lms%20internship/src/pages/teacher/TeacherQuestionsPage.tsx)
  - Transformed `saveEditQuestion` into an asynchronous call invoking `updateQuizQuestion`.
  - Added `handleDeleteQuestion` with confirmation prompt and total marks updating.
  - Added visual error and success banners.
  - Integrated `useSearchParams` to load persisted quizzes when navigating with `?quizId=...`.

---

### 2.2 GAP-04: Self-Service Password Reset Workflow

#### Root Cause Analysis
The Spring Boot backend contained a complete password reset implementation in `AuthController.java` and `AuthService.java` backed by the `password_reset_tokens` table. However, the React single-page application lacked all user-facing interfaces: `LoginPage.tsx` had no "Forgot password?" link, no views existed for initiating resets or submitting new credentials, and no recovery routes were declared in `src/routes/index.tsx`.

#### Security Architecture Verified
1. **Cryptographic Token Storage:** `AuthService.forgotPassword()` generates a secure 32-byte token and stores its SHA-256 URL-safe Base64 digest in PostgreSQL (`token_hash`).
2. **Anti-Enumeration Protection:** If a non-existent email is submitted, the endpoint logs the request and returns identical HTTP 200 responses to prevent username harvesting.
3. **Single-Use Enforcement:** When a token is consumed during `resetPassword()`, `consumed = true` is persisted. Subsequent attempts with the same token fail with `400 Bad Request`.
4. **Time-Based Expiration:** Tokens expire after 24 hours (`expiry_date = NOW() + 24 hours`). Expired tokens fail with `400 Bad Request`.
5. **Password Recycling Prevention:** New password cannot match the existing password hash.

#### Frontend Implementation
- **Login Screen:** [`src/pages/auth/LoginPage.tsx`](file:///Users/krishnagarg/lms%20internship/src/pages/auth/LoginPage.tsx)
  - Added visible "Forgot password?" navigation link above password input pointing to `/forgot-password`.
- **Forgot Password View:** [`src/pages/auth/ForgotPasswordPage.tsx`](file:///Users/krishnagarg/lms%20internship/src/pages/auth/ForgotPasswordPage.tsx)
  - Dedicated form with email validation calling `forgotPassword({ email })`.
  - Renders user instructions upon dispatch and navigation actions to `/login` and `/reset-password`.
- **Reset Password View:** [`src/pages/auth/ResetPasswordPage.tsx`](file:///Users/krishnagarg/lms%20internship/src/pages/auth/ResetPasswordPage.tsx)
  - Automatically extracts `token` from URL query parameter (`?token=...`) with manual token input fallback.
  - Validates password length (&ge; 8 characters) and password confirmation matching.
  - Invokes `resetPassword({ token, newPassword })` and presents clear confirmation with navigation to `/login`.
- **Routing:** [`src/routes/index.tsx`](file:///Users/krishnagarg/lms%20internship/src/routes/index.tsx)
  - Registered `/forgot-password` and `/reset-password` as public routes.

---

### 2.3 GAP-05: Admin Faculty-Subject Assignment Interface

#### Root Cause Analysis
The backend controller `AdminEnrollmentController.java` provided endpoints to link faculty members to academic subjects (`POST/DELETE /api/admin/subjects/{subjectId}/teachers`). The functions were declared in `src/api/lmsApi.ts`, but were never referenced or mounted in the UI. Administrators had no interface to manage subject-faculty teaching assignments.

#### Frontend Implementation
- **Dual-Tab Administration:** [`src/pages/admin/AdminTeachersPage.tsx`](file:///Users/krishnagarg/lms%20internship/src/pages/admin/AdminTeachersPage.tsx)
  - Tab 1: **Faculty Verifications** (preserves existing teacher approval/rejection moderation flow).
  - Tab 2: **Faculty-Subject Assignments** (new management view).
- **Curriculum Subject Selection:**
  - Dynamically loads active subjects via `getSubjects()`.
  - Shows subject code and live count of currently assigned faculty.
- **Assigned Faculty Directory:**
  - Fetches assigned teachers for selected subject via `getSubjectTeachers(selectedSubjectId)`.
  - Displays faculty member name, email, department, and removal action.
  - Clicking "Remove" prompts for confirmation and executes `removeTeacherFromSubject(selectedSubjectId, teacherId)`.
- **Assignment Form:**
  - Dropdown populated with verified approved teachers (`getAdminTeachers('APPROVED')`).
  - Automatically filters out teachers who are already assigned to the active subject.
  - Invoking "Assign to Subject" executes `assignTeacherToSubject(selectedSubjectId, { teacherId })` and refreshes the directory.

---

## 3. Verification & Evidence Matrix

### 3.1 Automated Backend Test Suite Results

```bash
JAVA_HOME="$(pwd)/.jdk21/jdk-21.0.6+7/Contents/Home" \
SPRING_DATASOURCE_PASSWORD="SecureLearnPulsePass2026!" \
./.tools/apache-maven-3.9.6/bin/mvn \
-Dtest=QuizEditPersistenceTest,AuthPasswordResetTest,EnrollmentIntegrationTest,CourseProgressionIntegrationTest test
```

| Test Class | Target Component | Tests Run | Failures | Errors | Status |
|:---|:---|:---:|:---:|:---:|:---:|
| `QuizEditPersistenceTest` | GAP-03 (Quiz Edit Persistence & Deletion) | 6 | 0 | 0 | **PASS** |
| `AuthPasswordResetTest` | GAP-04 (Password Reset Security Lifecycle) | 6 | 0 | 0 | **PASS** |
| `EnrollmentIntegrationTest` | GAP-05 & GAP-01 (Faculty Assignment & Enrollment) | 13 | 0 | 0 | **PASS** |
| `CourseProgressionIntegrationTest` | GAP-02 (Prerequisite Progression Gating) | 10 | 0 | 0 | **PASS** |
| **Total Test Suite** | **Milestones 16.0, 16.1 & 16.2 Verification** | **35** | **0** | **0** | **BUILD SUCCESS** |

#### Key Scenarios Covered in `QuizEditPersistenceTest`:
1. `teacherCanUpdateQuestionPersisted`: Updates question text, options, correct answer, marks; verifies direct DB reload and `totalMarks` recalculation.
2. `rejectQuestionUpdateWithDuplicateOptions`: Verifies HTTP 400 when options are not distinct.
3. `rejectUnauthorizedTeacherModification`: Verifies HTTP 403 when another teacher attempts modifying the quiz.
4. `rejectModificationIfStudentAttemptsExist`: Verifies HTTP 400 when attempting to modify questions of an active quiz with recorded student attempts.
5. `teacherCanDeleteQuestion`: Deletes question from database and validates `totalMarks` recalculation.
6. `rejectDeletionWhenOnlyOneQuestionRemains`: Verifies HTTP 400 preventing empty quizzes.

#### Key Scenarios Covered in `AuthPasswordResetTest`:
1. `testForgotPasswordSuccess`: Verifies reset request dispatches token and persists SHA-256 hash in DB.
2. `testForgotPasswordNonExistentEmail`: Verifies HTTP 200 anti-enumeration response for unknown emails.
3. `testResetPasswordWorkflowSuccess`: Completes full token reset, verifies `consumed = true`, verifies new password login succeeds, and old password fails (HTTP 401).
4. `testResetPasswordConsumedTokenFails`: Verifies HTTP 400 when attempting to reuse an already consumed token.
5. `testResetPasswordExpiredTokenFails`: Verifies HTTP 400 for expired tokens.
6. `testResetPasswordSamePasswordFails`: Verifies HTTP 400 when new password matches the existing password.

---

### 3.2 Frontend Build & Typecheck Verification

```bash
# 1. Strict TypeScript Typecheck
npx tsc --noEmit
# Exit Code: 0 (No errors)

# 2. Production Vite Bundle
npm run build
# Exit Code: 0
# Built in 2.57s:
#   dist/assets/TeacherQuestionsPage-DZrSBCro.js (20.64 kB)
#   dist/assets/AdminTeachersPage-DIQSLGAd.js (17.24 kB)
#   dist/assets/index-HtnaSM7I.js (339.66 kB)
```

---

### 3.3 Live Docker Compose Integration Test Execution

The live multi-container environment was tested end-to-end via `python3 verify_milestone_16_2.py`:

```
========================================================
[*] 1. Authenticating seeded accounts (Admin, Teacher 1, Teacher 2)
========================================================
Admin authenticated: ID dd88db3a-cd16-466a-b134-d3f89404ec75
Teacher 1 authenticated: ID 030eec6c-31db-47e1-ba56-522397b65fe6
Teacher 2 authenticated: ID e4430ebd-c015-45b3-a9f7-a42a0bbe0a93
Test Student created and verified: student_reset_6d800d@learnpulse.ai

========================================================
[*] 2. Testing GAP-03: AI Quiz Question Edit Persistence & Deletion
========================================================
✓ Teacher 1 successfully updated Question 1 via PUT /api/teacher/quizzes/{quizId}/questions/{questionId}
✓ Question edits verified persisted in database and reloaded via GET /api/teacher/quizzes/{quizId}
✓ Unauthorized teacher 2 update correctly rejected with 403 Forbidden
✓ Duplicate option choices correctly rejected with 400 Bad Request
✓ Question 2 deleted successfully
✓ Verified totalMarks recalculated from 7 to 4 upon question deletion

========================================================
[*] 3. Testing GAP-04: Self-Service Password Reset
========================================================
✓ Forgot password request completed with anti-enumeration 200 response
✓ Verified cryptographically hashed token persisted in PostgreSQL (Token ID: 2d6d2f82-75ee-421d-ac53-61eb90dbaaf5)
✓ Password successfully reset via POST /api/auth/reset-password
✓ Login succeeded using new password
✓ Old password correctly rejected with 401 Unauthorized
✓ Token reuse attempt correctly rejected with 400 Bad Request

========================================================
[*] 4. Testing GAP-05: Admin Faculty-Subject Assignment
========================================================
✓ Current assigned teachers retrieved via GET /api/admin/subjects/27d69568-a093-40fe-bce7-2e83e58e851c/teachers
✓ Teacher 2 successfully assigned via POST /api/admin/subjects/27d69568-a093-40fe-bce7-2e83e58e851c/teachers
✓ Verified both Teacher 1 and Teacher 2 are now listed as assigned faculty
✓ Duplicate teacher assignment correctly rejected with 409 Conflict
✓ Teacher 2 removed from subject via DELETE /api/admin/subjects/{sub_id}/teachers/{teacher2_id}
✓ Verified subject faculty list accurately reflects removal

========================================================
[*] ALL MILESTONE 16.2 TESTS PASSED SUCCESSFULLY!
========================================================
```

---

## 4. Backlog Status Post-Milestone 16.2

With Milestone 16.2 complete, the status of the LearnPulse canonical gap register is:

| Canonical Gap ID | Severity | Status | Verified In Milestone |
|:---|:---:|:---:|:---:|
| **GAP-01** (Enrollment picker route mismatch) | P0 | **`VERIFIED FIXED`** | Milestone 16.0 |
| **GAP-02** (Course progression & chapter prerequisites UI) | P1 | **`VERIFIED FIXED`** | Milestone 16.1 |
| **GAP-03** (AI quiz question edit persistence & deletion) | P1 | **`VERIFIED FIXED`** | Milestone 16.2 |
| **GAP-04** (Self-service password reset views & flows) | P1 | **`VERIFIED FIXED`** | Milestone 16.2 |
| **GAP-05** (Admin faculty-subject assignment interface) | P1 | **`VERIFIED FIXED`** | Milestone 16.2 |
| **GAP-06** (Academic subject & chapter CRUD UI) | P1 | **`OPEN`** | Target: Milestone 16.3 |
| **GAP-07** (Extended student & teacher profiles) | P2 | **`OPEN`** | Target: Milestone 16.3 |
| **GAP-08** (Lecture notes creation engine UI) | P2 | **`OPEN`** | Target: Milestone 16.3 |
| **GAP-09** (AI document summarization trigger) | P2 | **`OPEN`** | Target: Milestone 16.3 |
| **GAP-10 – GAP-15** (Practice mode, user editing, nav cleanup) | P2/P3 | **`OPEN`** | Target: Milestone 16.4 |
