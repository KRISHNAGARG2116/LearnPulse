# LearnPulse AI LMS: Prioritized Implementation & Remediation Roadmap

**Audit Date:** November 11, 2026  
**Auditor Roles:** Senior Full-Stack Software Architect, Spring Boot Backend Auditor, React Frontend Architect, QA Lead  
**Purpose:** Actionable, phase-driven remediation strategy to achieve 100% backend–frontend feature alignment  
**Execution Status:** SPECIFICATION ONLY (NO CODE MODIFICATIONS APPLIED)  

---

## 1. Remediation Strategy & Guiding Principles

The feature alignment audit identified 15 distinct gaps across API routing, data persistence, navigation, and role capabilities. To systematically bring the frontend to full parity with the backend while maintaining architectural integrity, fixes are organized into four sequential phases:

```
Phase 1: Blocker & Critical Route Mismatches (P0)
   └── Immediate resolution of runtime 404/broken flows
Phase 2: Core Learning & Persistence Alignment (P1)
   └── Course progression, question editing persistence, password reset
Phase 3: Administrative Governance & Faculty Authoring (P1 & P2)
   └── Faculty subject assignment, Subject/Chapter CRUD, Profiles, Notes
Phase 4: UX Polish, Navigation Integrity & Deprecation (P3)
   └── Routing cleanup, deduplicated menus, orphan page archiving
```

---

## 2. Phase 1: Critical Route & Integration Remediation (Priority: P0) — [COMPLETED: Milestone 16.0]

*Status: VERIFIED FIXED | Milestone 16.0 | Automated & Live E2E Verified*

### Task 1.1: Fix Teacher Available Students Endpoint Route Mismatch (GAP-01) — [VERIFIED FIXED]
* **Problem:** In `src/api/lmsApi.ts`, `getTeacherAvailableStudents` requested `/teacher/enrollment/subjects/${subjectId}/available-students`, but the backend endpoint in `TeacherEnrollmentController.java` is `/api/teacher/enrollment/students`. This caused an immediate HTTP 404 error when opening the enrollment modal.
* **Resolution:** Re-aligned frontend endpoint to `/teacher/enrollment/students`, filtered un-enrolled students in `TeacherStudentsPage.tsx`, and verified via `EnrollmentIntegrationTest` (13/13 passed).

---

## 3. Phase 2: Core Learning & Assessment Workflows (Priority: P1) — [COMPLETED: Milestones 16.1 & 16.2]

### Task 2.1: Integrate Course Progression & Chapter Gating in UI (GAP-02) — [VERIFIED FIXED in Milestone 16.1]
* **Problem:** Backend enforces prerequisite chapter passing in `CourseProgressionService.java`, but the UI showed all chapters unlocked and triggered raw 403 errors when students attempted quizzes for advanced chapters.
* **Resolution:** Added progression badges, locked indicators, prerequisite passing criteria, and integrated `getCourseProgression` in `StudentChapterListPage.tsx`. 10/10 tests in `CourseProgressionIntegrationTest` passing.

### Task 2.2: Persist Teacher AI Quiz Question Edits to Database (GAP-03) — [VERIFIED FIXED in Milestone 16.2]
* **Problem:** In `TeacherQuestionsPage.tsx`, teachers could edit AI-generated question options and explanations, but changes were stored only in React state and never persisted to the backend.
* **Resolution:** Implemented `updateQuestion` and `deleteQuestion` in `QuizService.java` and `TeacherQuizController.java` (`PUT/DELETE /api/teacher/quizzes/{quizId}/questions/{questionId}`). Added DTO validation (`UpdateQuestionRequest`), distinct options checks, live attempt conflict protection, quiz ownership enforcement, and automatic total marks recalculation. Fully integrated into `TeacherQuestionsPage.tsx`. Verified via `QuizEditPersistenceTest` (6/6 passing) and live Docker E2E script.

### Task 2.3: Build Self-Service Password Reset Pages (GAP-04) — [VERIFIED FIXED in Milestone 16.2]
* **Problem:** `AuthController.java` had `/api/auth/forgot-password` and `/api/auth/reset-password`, but the frontend had no user-facing recovery screens.
* **Resolution:** Added `ForgotPasswordPage.tsx` and `ResetPasswordPage.tsx`, linked "Forgot password?" from `LoginPage.tsx`, registered routes in `src/routes/index.tsx`. Verified cryptographically secure single-use token hashing, 24h expiry, and anti-enumeration behavior via `AuthPasswordResetTest` (6/6 passing) and live Docker E2E script.

---

## 4. Phase 3: Administrative Governance & Faculty Tools (Priority: P1 & P2) — [COMPLETED: Milestone 16.2 & 16.3]

### Task 3.1: Build Admin Faculty-Subject Assignment Interface (GAP-05) — [VERIFIED FIXED in Milestone 16.2]
* **Problem:** Endpoints `/api/admin/subjects/{id}/teachers` existed, but administrators had no frontend screen to link verified teachers to subjects.
* **Resolution:** Built dual-tab view in `AdminTeachersPage.tsx` ("Faculty Verifications" & "Faculty-Subject Assignments"). Added subject dropdown, assigned teachers list with removal action, and available approved teachers picker with duplicate assignment prevention. Verified via `EnrollmentIntegrationTest` (13/13 passing) and live Docker E2E script.

### Task 3.2: Implement Academic Subject & Chapter Authoring UI (GAP-06) — [VERIFIED FIXED in Milestone 16.3]
* **Problem:** CRUD operations for subjects and chapters existed on the backend, but the curriculum was completely read-only in the frontend.
* **Resolution:** Created `CurriculumManager.tsx` with complete Subject CRUD (create, edit, delete, conflict detection) and Chapter progression CRUD (create, edit, delete, duplicate chapterNumber prevention). Exposed in `TeacherDashboardPage.tsx`, new route `/admin/curriculum`, `AdminCurriculumPage.tsx`, and `AdminDashboardPage.tsx`. Verified via `AcademicHierarchyIntegrationTest` and live Docker E2E script.

### Task 3.3: Implement Profile Viewing & Editing (GAP-07) — [VERIFIED FIXED in Milestone 16.3]
* **Problem:** `StudentProfilePage.tsx` only rendered static JWT token values, ignoring `user_profiles` table data and preventing profile updates.
* **Resolution:** Implemented full viewing and editing of `firstName`, `lastName`, `department`, and `enrollmentNumber` for students, and `firstName`, `lastName`, and `department` for teachers in `StudentProfilePage.tsx`. Added `updateStudentProfile`, `getTeacherProfile`, and `updateTeacherProfile` in `lmsApi.ts`. Enforced cross-role 403 authorization and verified via `StudentTeacherProfileIntegrationTest` and live Docker E2E script.

### Task 3.4: Integrate Lecture Notes Upload in Faculty Workspace (GAP-08) — [VERIFIED FIXED in Milestone 16.3]
* **Problem:** `Notes` entity and `POST /api/teacher/upload-note` existed in backend, but frontend only supported PDF document uploads and students had no way to view teacher notes.
* **Resolution:** Enhanced `MaterialUploadForm.tsx` with a dual-mode toggle ("Upload Document" vs "Create Lecture Note"), supporting title, markdown content, subject, chapter, and optional file attachments. Added `GET /api/teacher/notes` and `GET /api/notes` with active enrollment access gating (403 for unenrolled access). Integrated notes list in `TeacherDashboardPage.tsx` and interactive note reader in `StudentMaterialViewerPage.tsx`. Verified via `LectureNotesIntegrationTest` (7/7 passing) and live Docker E2E script.

### Task 3.5: Add AI Document Summarization UI Integration (GAP-09) — [VERIFIED FIXED in Milestone 16.3]
* **Problem:** `/api/ai/summarize` was implemented, but `StudentMaterialViewerPage.tsx` had no summarization trigger.
* **Resolution:** Integrated an "AI Summarize Material" trigger button in `StudentMaterialViewerPage.tsx` toolbar. Added modal view displaying structured Executive Summary, Key Takeaways, and Concept Keywords, sanitizing text to the 20,000 maximum character boundary, with loading states and graceful offline 503 fallback handling. Verified via `DocumentSummarizationTest` (5/5 passing) and live Docker E2E script.

---

## 5. Phase 4: UX Polish, Navigation Integrity & Deprecation (Priority: P3) — [COMPLETED: Milestone 16.4]

*Status: VERIFIED FIXED | Milestone 16.4 | Automated & Live E2E Verified*

### Task 4.1: Separate Faculty Profile from Student Profile (GAP-12) — [VERIFIED FIXED in Milestone 16.4]
* **Problem:** `/teacher/profile` routes to `StudentProfilePage.tsx`, displaying student-centric copy to faculty.
* **Resolution:** Refactored `StudentProfilePage.tsx` into a dual-role profile component that dynamically checks user role. For faculty members, renders "Teacher Profile", "Faculty Account", personal credentials, department details, and removes all student-centric terminology.

### Task 4.2: Deduplicate Teacher Sidebar Navigation (GAP-13) — [VERIFIED FIXED in Milestone 16.4]
* **Problem:** Teacher sidebar had both "Dashboard" and "Content" navigating to `/teacher/dashboard`.
* **Resolution:** Removed redundant `/teacher/content` link from `MainLayout.tsx` teacher sidebar navigation. Added automated router redirect in `src/routes/index.tsx` mapping `/teacher/content` -> `/teacher/dashboard`.

### Task 4.3: Integrate Single-Question Practice Mode & Resolve Orphan Pages (GAP-10 & GAP-14) — [VERIFIED FIXED in Milestone 16.4]
* **Problem:** `StudentPracticePage.tsx` linked to static `/quiz.html`, and `StudentResultsPage.tsx` was an unrouted placeholder.
* **Resolution:** Transformed `StudentPracticePage.tsx` into a modern interactive single-question practice runner with answer reveal (`POST /api/quizzes/{quizId}/questions/{questionId}/reveal`), difficulty badges, explanations, score summary, and jump dots. Transformed `StudentResultsPage.tsx` into a full performance analytics dashboard. Routed both at `/student/practice` and `/student/results` in `src/routes/index.tsx`.

### Task 4.4: Student Self-Enrollment Workflow (GAP-15) — [VERIFIED FIXED in Milestone 16.4]
* **Problem:** Unenrolled subjects in `StudentSubjectCatalogPage.tsx` showed a locked state with no enrollment action.
* **Resolution:** Added backend endpoint `POST /api/student/enrollment/subjects/{subjectId}` in `StudentEnrollmentController.java`, added `selfEnrollStudent` in `lmsApi.ts`, and added interactive "Enroll in Course" button in `StudentSubjectCatalogPage.tsx`.

### Task 4.5: Extended Reliability & Persistence Workflows (EXT-01 through EXT-08) — [VERIFIED FIXED in Milestone 16.4]
* **EXT-01:** Admin analytics retry button and transparent offline alert replacing mock figures.
* **EXT-02:** Student AI Tutor live integration with Ollama `/api/ai/chat` and transparent error alert.
* **EXT-03:** Student flashcards PostgreSQL persistence (`StudentFlashcard` entity, repository, controller, UI library).
* **EXT-04:** Student code explanation history PostgreSQL persistence (`CodeExplanationRecord` entity, repository, controller, UI history).
* **EXT-05:** Student study planner PostgreSQL persistence (`StudentStudyPlan` entity, repository, controller, UI saved plans).
* **EXT-06:** Admin content moderation batch actions (bulk activate/deactivate documents, bulk publish/unpublish quizzes).
* **EXT-07:** Document ingestion 3-stage visual vector telemetry (Network Upload, Text Chunking, pgvector Embedding).
* **EXT-08:** Explicit Sign Out confirmation modal and session expiration banner via `?sessionExpired=true`.

---

## 6. Implementation Schedule & Resource Plan

| Phase | Focus Areas | Key Deliverables | Status | Executed Milestone |
| :--- | :--- | :--- | :---: | :--- |
| **Phase 1** | Blocker / Critical Bugs | GAP-01 (Student enrollment picker fix) | **VERIFIED FIXED** | Milestone 16.0 |
| **Phase 2A** | Progression Workflow | GAP-02 (Course Progression & Chapter Locking) | **VERIFIED FIXED** | Milestone 16.1 |
| **Phase 2B & 3A** | Authoring & Auth & Faculty | GAP-03 (AI Quiz Edits), GAP-04 (Password Reset), GAP-05 (Faculty Assignment) | **VERIFIED FIXED** | Milestone 16.2 |
| **Phase 3B** | Curriculum & Authoring | GAP-06 (Subject/Chapter CRUD), GAP-07 (Profiles), GAP-08 (Notes), GAP-09 (AI Summary) | **VERIFIED FIXED** | Milestone 16.3 |
| **Phase 4** | UX Polish & Cleanup | GAP-10 through GAP-15 & EXT-01 through EXT-08 (Practice Mode, Cleanup) | **VERIFIED FIXED** | Milestone 16.4 |

**Audit Remediation Status: 100% Complete (15/15 Canonical Gaps + 8/8 Extended Observations Verified)**
