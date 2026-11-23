# LearnPulse AI LMS: Comprehensive Feature Gap & Discrepancy Analysis

**Audit Date:** November 11, 2026  
**Auditor Roles:** Senior Full-Stack Software Architect, Spring Boot Backend Auditor, React Frontend Architect, QA Lead  
**Scope:** Root-cause analysis of all functional, architectural, routing, and data-flow discrepancies between backend and frontend  

---

## 1. Executive Summary & Defect Severity Categorization

During the feature alignment audit, 15 distinct architectural and functional gaps were discovered across user workflows, API contracts, database persistence, and navigation. 

Each issue is classified according to industry-standard defect severity:
* **P0 (Blocker / Critical):** Runtime errors, broken API routes returning HTTP 4xx/5xx, or complete workflow breakdown.
* **P1 (High):** Major user-facing capabilities implemented in backend that are entirely inaccessible, unpersisted, or broken.
* **P2 (Medium):** Incomplete integrations, missing sub-features, lack of profile customization, or unexposed secondary workflows.
* **P3 (Low / Polish):** Redundant navigation links, UX inconsistencies, mislabeled role views, and orphan dead-code components.

### Summary Breakdown:
* **P0 Critical Issues:** 1
* **P1 High Severity Issues:** 5
* **P2 Medium Severity Issues:** 5
* **P3 Low Severity Issues:** 4
* **Total Discovered Issues:** 15

---

## 2. Detailed Discrepancy & Gap Inventory

---

### GAP-01: Critical API Route Mismatch in Teacher Student Enrollment

* **Severity:** **P0 (Critical / Blocker)**
* **Feature:** Teacher Student Enrollment Management
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/TeacherEnrollmentController.java` (Line 79)
* **Frontend Location:** `src/api/lmsApi.ts` (Line 138) & `src/pages/teacher/TeacherStudentsPage.tsx` (Lines 65–85)
* **Relevant Endpoints:**
  * Called by Frontend: `GET /api/teacher/enrollment/subjects/${subjectId}/available-students`
  * Implemented in Backend: `GET /api/teacher/enrollment/students`
* **Evidence:**
  * In `lmsApi.ts`:
    ```typescript
    export const getTeacherAvailableStudents = async (subjectId: string): Promise<StudentSummaryDTO[]> => {
      const res = await apiClient.get<ApiResponse<StudentSummaryDTO[]>>(`/teacher/enrollment/subjects/${subjectId}/available-students`);
      return res.data.data || [];
    };
    ```
  * In `TeacherEnrollmentController.java`:
    ```java
    @GetMapping("/students")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    @Operation(summary = "List All Students (Safe Summary)")
    public ResponseEntity<ApiResponse<List<StudentSummaryDTO>>> getAllStudents(@AuthenticationPrincipal User teacher)
    ```
* **Impact:** Whenever a teacher visits `TeacherStudentsPage.tsx`, `fetchStudentsForSubject()` fires `Promise.all([getTeacherEnrolledStudents, getTeacherAvailableStudents])`. The second call immediately fails with an **HTTP 404 Not Found**, setting the page error state and completely disabling the student enrollment picker modal.
* **Recommended Fix:**
  Update `getTeacherAvailableStudents` in `src/api/lmsApi.ts` to call `/teacher/enrollment/students` (or update `TeacherEnrollmentController` to provide `/subjects/{subjectId}/available-students` which filters out already enrolled students).

---

### GAP-02: Course Progression and Chapter Prerequisites Not Integrated in UI

* **Severity:** **P1 (High)**
* **Feature:** Sequential Chapter Gating & Course Progression
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/StudentProgressionController.java` & `src/main/java/com/learnpulse/backend/service/CourseProgressionService.java`
* **Frontend Location:** `src/pages/student/StudentChapterListPage.tsx` & `src/api/lmsApi.ts`
* **Relevant Endpoint:** `GET /api/student/courses/{subjectId}/progression`
* **Evidence:**
  * `CourseProgressionService.java` (lines 48–80) calculates chapter completion, percentage mastery, and enforces that Chapter N+1 cannot be attempted until Chapter N's quiz is passed (score >= 60%).
  * In `StudentQuizController.java` (line 47), `getQuizByIdForStudent` invokes `courseProgressionService.validateQuizAccess(student, quiz)`, throwing HTTP 403 Forbidden if prerequisites are unmet.
  * In `src/api/lmsApi.ts`, no function exists for `/api/student/courses/{subjectId}/progression`.
  * In `StudentChapterListPage.tsx`, all chapters and quizzes are rendered as unlocked with active "Take Quiz" buttons.
* **Impact:** Students receive no visual feedback regarding locked chapters or prerequisite requirements. When clicking "Take Quiz" on a gated chapter, the request fails with a raw HTTP 403 error.
* **Recommended Fix:**
  Add `getCourseProgression(subjectId)` to `src/api/lmsApi.ts`. Update `StudentChapterListPage.tsx` to display lock badges, progress bars, and disable "Take Quiz" buttons for locked chapters.

---

### GAP-03: In-Memory AI Quiz Question Editing Disconnected from Persistence

* **Severity:** **P1 (High)**
* **Feature:** AI Quiz Generation & Teacher Question Authoring
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/AiQuizController.java` & `src/main/java/com/learnpulse/backend/controller/TeacherQuizController.java`
* **Frontend Location:** `src/pages/teacher/TeacherQuestionsPage.tsx` (Lines 155–188)
* **Relevant Endpoints:** `POST /api/ai/generate-quiz`, `POST /api/teacher/quizzes/{id}/publish`
* **Evidence:**
  * In `TeacherQuestionsPage.tsx`, the teacher can click "Edit" on any generated question, modify options, and click "Save Question".
  * In `saveEditQuestion` (lines 168–187):
    ```typescript
    const updatedQuestions = [...successResponse.questions];
    updatedQuestions[editingIndex] = { ... };
    setSuccessResponse({ ...successResponse, questions: updatedQuestions });
    setEditingIndex(null);
    ```
  * Only React local state is modified. No backend API call is made.
  * Clicking "Publish Quiz" calls `publishQuiz(successResponse.quizId)`, which simply updates the quiz status in PostgreSQL without the teacher's edits.
* **Impact:** Teachers believe they have refined the quiz questions, but students receive the original AI-generated text. The teacher's edits are lost on page refresh.
* **Recommended Fix:**
  Implement a question update endpoint in `TeacherQuizController` (e.g., `PUT /api/teacher/quizzes/{quizId}/questions/{questionId}`) and invoke it in `saveEditQuestion`.

---

### GAP-04: Self-Service Password Reset Missing in Frontend

* **Severity:** **P1 (High)**
* **Feature:** User Authentication & Password Recovery
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/AuthController.java` (Lines 48–66)
* **Frontend Location:** `src/pages/auth/LoginPage.tsx` & `src/api/lmsApi.ts`
* **Relevant Endpoints:**
  * `POST /api/auth/forgot-password` (accepts `{ email }`, sends email token)
  * `POST /api/auth/reset-password` (accepts `{ token, newPassword }`)
* **Evidence:**
  * `AuthController.java` provides fully implemented and tested forgot/reset endpoints backed by `PasswordResetTokenRepository` and `EmailService`.
  * `LoginPage.tsx` contains only Email and Password fields with no "Forgot Password?" link.
  * No `ForgotPasswordPage.tsx` or `ResetPasswordPage.tsx` exists in `src/pages/auth/`.
* **Impact:** End users who forget their credentials have no mechanism to recover access. Only an administrator can manually initiate a password reset via `AdminUsersPage.tsx`.
* **Recommended Fix:**
  Create `ForgotPasswordPage.tsx` and `ResetPasswordPage.tsx`, declare `forgotPassword` and `resetPassword` in `src/api/lmsApi.ts`, and link them from `LoginPage.tsx`.

---

### GAP-05: Missing Admin Faculty-Subject Assignment Interface

* **Severity:** **P1 (High)**
* **Feature:** Academic Curriculum Faculty Assignment
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/AdminEnrollmentController.java`
* **Frontend Location:** `src/api/lmsApi.ts` (Lines 159–171) & `src/pages/admin/`
* **Relevant Endpoints:**
  * `POST /api/admin/subjects/{subjectId}/teachers` (`assignTeacherToSubject`)
  * `DELETE /api/admin/subjects/{subjectId}/teachers/{teacherId}` (`removeTeacherFromSubject`)
  * `GET /api/admin/subjects/{subjectId}/teachers` (`getSubjectTeachers`)
* **Evidence:**
  * All three functions are declared in `src/api/lmsApi.ts`.
  * Searching all frontend components reveals **zero usage** of these functions.
  * Neither `AdminDashboardPage.tsx`, `AdminUsersPage.tsx`, nor `AdminTeachersPage.tsx` has any UI component or modal to assign an approved teacher to a subject.
* **Impact:** Administrators cannot assign teachers to subjects through the UI. Teachers have no subjects in their dashboard unless manual SQL inserts are executed.
* **Recommended Fix:**
  Add a "Faculty Assignments" tab or modal in `AdminTeachersPage.tsx` allowing administrators to select a subject and assign/unassign verified teachers.

---

### GAP-06: Missing Academic Subject and Chapter CRUD Interfaces

* **Severity:** **P1 (High)**
* **Feature:** Course & Syllabus Authoring
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/SubjectController.java` & `ChapterController.java`
* **Frontend Location:** `src/api/lmsApi.ts` & `src/pages/`
* **Relevant Endpoints:**
  * `POST /api/subjects` (`createSubject`)
  * `PUT /api/subjects/{id}` (`updateSubject`)
  * `DELETE /api/subjects/{id}` (`deleteSubject`)
  * `POST /api/subjects/{subjectId}/chapters` (`createChapter`)
  * `PUT /api/chapters/{id}` (`updateChapter`)
  * `DELETE /api/chapters/{id}` (`deleteChapter`)
* **Evidence:**
  * `createSubject` and `createChapter` exist in `lmsApi.ts` but are uncalled by any page.
  * `updateSubject`, `deleteSubject`, `updateChapter`, and `deleteChapter` are not even defined in `lmsApi.ts`.
  * No frontend page allows creating a new subject or adding a chapter to an existing subject.
* **Impact:** The curriculum structure is completely static in the UI. New courses cannot be established through the web application.
* **Recommended Fix:**
  Add subject and chapter authoring modals in `TeacherDashboardPage.tsx` and an admin curriculum management view in `AdminDashboardPage.tsx`.

---

### GAP-07: Extended Student and Teacher Profiles Not Rendered or Editable

* **Severity:** **P2 (Medium)**
* **Feature:** User Profile & Professional Credentials
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/StudentProfileController.java` & `TeacherProfileController.java`
* **Frontend Location:** `src/pages/student/StudentProfilePage.tsx`
* **Relevant Endpoints:**
  * `GET /api/student/profile` & `PUT /api/student/profile`
  * `GET /api/teacher/profile` & `PUT /api/teacher/profile`
* **Evidence:**
  * `UserProfile.java` contains fields: `bio`, `gradeLevel`, `targetExam`, `institution`, `qualification`, `yearsOfExperience`, `specialization`, `department`.
  * `StudentProfilePage.tsx` (lines 28–44) only displays email, role, and userId read from the JWT in `useAuth()`.
  * Neither `GET` nor `PUT` profile endpoints are ever invoked.
* **Impact:** Rich profile attributes stored in `user_profiles` are neither visible nor modifiable by students or teachers.
* **Recommended Fix:**
  Fetch the authoritative profile from `/api/student/profile` on mount in `StudentProfilePage.tsx` and add an edit form allowing users to update their bio and educational targets.

---

### GAP-08: Lecture Notes Creation Engine Unexposed in Frontend

* **Severity:** **P2 (Medium)**
* **Feature:** Teacher Lecture Notes & Attachments
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/TeacherDocumentUploadController.java` (Line 58)
* **Frontend Location:** `src/components/teacher/MaterialUploadForm.tsx`
* **Relevant Endpoint:** `POST /api/teacher/upload-note`
* **Evidence:**
  * Backend has `Notes.java`, `NotesRepository.java`, and `NotesService.createNote()`.
  * `TeacherDocumentUploadController.java` exposes `POST /api/teacher/upload-note` supporting multipart note titles, textual content, and optional attachments.
  * `MaterialUploadForm.tsx` only exposes file uploads via `POST /api/teacher/upload-pdf`.
* **Impact:** The entire lecture notes entity and workflow is dead code from the perspective of the frontend user interface.
* **Recommended Fix:**
  Add a "Create Lecture Note" form tab in `MaterialUploadForm.tsx` calling `POST /api/teacher/upload-note`.

---

### GAP-09: AI Document Summarization Feature Unexposed in UI

* **Severity:** **P2 (Medium)**
* **Feature:** Document Summarization AI
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/AiFeaturesController.java` (Line 42)
* **Frontend Location:** `src/api/lmsApi.ts` (Line 211) & `src/pages/student/StudentMaterialViewerPage.tsx`
* **Relevant Endpoint:** `POST /api/ai/summarize`
* **Evidence:**
  * `summarizeContent` is declared in `src/api/lmsApi.ts`.
  * `StudentMaterialViewerPage.tsx` allows downloading and viewing documents, but provides no "Summarize with AI" button.
* **Impact:** Students cannot trigger AI synthesis of lengthy lecture documents from the document viewer.
* **Recommended Fix:**
  Add an "AI Summarize" button in `StudentMaterialViewerPage.tsx` that calls `summarizeContent` and displays the generated summary in a modal.

---

### GAP-10: Single-Question Answer Reveal Feature Absent in React SPA

* **Severity:** **P2 (Medium)**
* **Feature:** Interactive Quiz Practice Answer Reveal
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/StudentQuizController.java` (Line 51)
* **Frontend Location:** `src/pages/student/StudentQuizExecutionPage.tsx` vs `src/main/resources/static/quiz.html`
* **Relevant Endpoint:** `POST /api/quizzes/{quizId}/questions/{questionId}/reveal`
* **Evidence:**
  * `StudentQuizController.revealAnswer` implements strict option-selection validation before returning the correct answer and explanation.
  * This feature was built into a standalone static HTML file (`src/main/resources/static/quiz.html`).
  * In the React application (`StudentQuizExecutionPage.tsx`), there is no reveal button; students can only take timed quizzes and submit the entire quiz at once.
* **Impact:** The interactive practice workflow is unavailable within the main React Single Page Application.
* **Recommended Fix:**
  Add a "Practice Mode" toggle in `StudentQuizExecutionPage.tsx` that renders an "Instant Check / Reveal Answer" button for practice quizzes.

---

### GAP-11: Admin User Profile Editing Unexposed in UI

* **Severity:** **P2 (Medium)**
* **Feature:** Admin User Directory Management
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/AdminUserController.java` (Line 61)
* **Frontend Location:** `src/api/lmsApi.ts` (Line 252) & `src/pages/admin/AdminUsersPage.tsx`
* **Relevant Endpoint:** `PATCH /api/admin/users/{id}`
* **Evidence:**
  * `updateAdminUserProfile` is declared in `lmsApi.ts`.
  * `AdminUsersPage.tsx` allows viewing user details, changing roles, initiating password resets, and deactivating accounts, but has no form to edit user names or emails.
* **Impact:** Administrators cannot correct typographical errors in user names or profile metadata.
* **Recommended Fix:**
  Add an "Edit Profile" action inside `AdminUsersPage.tsx` user details modal.

---

### GAP-12: Teacher Profile Route Reuses Student Profile Page with Hardcoded Labels

* **Severity:** **P3 (Low / UX)**
* **Feature:** Teacher Navigation & Branding
* **Backend Location:** `src/main/java/com/learnpulse/backend/controller/TeacherProfileController.java`
* **Frontend Location:** `src/routes/index.tsx` (Line 157) & `src/pages/student/StudentProfilePage.tsx`
* **Evidence:**
  * In `src/routes/index.tsx`:
    `<Route path="/teacher/profile" element={<StudentProfilePage />} />`
  * When a teacher clicks "Profile" in their sidebar, the page header reads "Student Profile" with student-centric subheadings.
* **Impact:** Degraded user experience and unprofessional UI presentation for faculty members.
* **Recommended Fix:**
  Create a dedicated `TeacherProfilePage.tsx` (or make `StudentProfilePage.tsx` role-adaptive) displaying faculty credentials and calling `/api/teacher/profile`.

---

### GAP-13: Duplicate Teacher Content Navigation Link

* **Severity:** **P3 (Low / UX)**
* **Feature:** Teacher Sidebar Navigation
* **Frontend Location:** `src/layouts/MainLayout.tsx` (Line 54) & `src/routes/index.tsx` (Line 155)
* **Evidence:**
  * In `MainLayout.tsx`:
    `{ name: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard }`
    `{ name: 'Content', path: '/teacher/content', icon: FolderKanban }`
  * In `routes/index.tsx`:
    `<Route path="/teacher/content" element={<TeacherDashboardPage />} />`
* **Impact:** Both "Dashboard" and "Content" in the teacher sidebar navigate to the exact same page (`TeacherDashboardPage`).
* **Recommended Fix:**
  Either remove the duplicate "Content" item from the sidebar or make `/teacher/content` default directly to the `Content Overview` tab.

---

### GAP-14: Orphan and Unrouted Student Pages in Codebase

* **Severity:** **P3 (Low / Code Cleanup)**
* **Feature:** Student Practice & Results Legacy Pages
* **Frontend Location:** `src/pages/student/StudentPracticePage.tsx` & `src/pages/student/StudentResultsPage.tsx`
* **Evidence:**
  * `StudentPracticePage.tsx` contains an external link to `/quiz.html`. In `src/routes/index.tsx`, route `/student/practice` points to `StudentSubjectCatalogPage`.
  * `StudentResultsPage.tsx` contains a basic attempts summary. In `src/routes/index.tsx`, route `/student/results` points to `StudentProgressPage`.
* **Impact:** Dead code in `src/pages/student/` that is never rendered by the React application.
* **Recommended Fix:**
  Archive or delete `StudentPracticePage.tsx` and `StudentResultsPage.tsx`, consolidating practice and result workflows into the modern active pages.

---

### GAP-15: Student Self-Enrollment Workflow Missing in Frontend

* **Severity:** **P3 (Low / UX)**
* **Feature:** Course Enrollment
* **Frontend Location:** `src/pages/student/StudentSubjectCatalogPage.tsx` (Lines 144–176)
* **Evidence:**
  * When viewing unenrolled subjects in the catalog, students see a lock badge and the text: `"Enrollment required to access course content. Contact your instructor."`
  * There is no "Request Enrollment" or "Enroll Now" button.
* **Impact:** Students cannot initiate course enrollment; they are entirely dependent on teachers knowing their user ID and manually enrolling them.
* **Recommended Fix:**
  Implement a student enrollment request feature or allow self-enrollment for open public courses.
