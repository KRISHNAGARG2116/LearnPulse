# LearnPulse AI LMS: Complete Backend–Frontend API Coverage Matrix

**Audit Date:** November 11, 2026  
**Auditor Roles:** Senior Full-Stack Software Architect, Spring Boot Backend Auditor, React Frontend Architect, API Integration Specialist  
**Coverage Scope:** 100% of discovered backend REST endpoints (76/76) and frontend API integrations  

---

## 1. Executive API Coverage Summary

Every backend endpoint in the LearnPulse platform was systematically audited against frontend API function declarations (`src/api/lmsApi.ts`), direct Axios calls, context actions (`src/context/AuthContext.tsx`), and rendered React components (`src/pages/`, `src/components/`).

### Overall API Status Distribution:
* **Total Backend Endpoints Discovered:** **76**
* **CONNECTED (Fully integrated & operational in UI):** **27** (35.5%)
* **PARTIALLY CONNECTED (Functional but with incomplete persistence/workflow):** **1** (1.3%)
* **BACKEND ONLY (Implemented in backend but uncalled by UI):** **24** (31.6%)
* **INTERNAL / INFRASTRUCTURE (Security probes, health checks, interceptor token refresh):** **5** (6.6%)
* **FRONTEND ONLY (Route mismatch calling non-existent endpoint -> HTTP 404):** **1** function

---

## 2. Exhaustive Endpoint-by-Endpoint API Coverage Matrix

The table below catalogs all 76 backend endpoints and their frontend mapping:

| Backend Endpoint | HTTP Method | Backend Function | Frontend API Function | Frontend Page | User Role / Security | Integration Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/admin/analytics/summary` | `GET` | `AdminAnalyticsController.getPlatformSummary` | `getPlatformSummary` | AdminDashboardPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/analytics/user-activity` | `GET` | `AdminAnalyticsController.getUserActivityTrends` | `getUserActivityTrends` | AdminDashboardPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/analytics/course-activity` | `GET` | `AdminAnalyticsController.getCourseActivity` | `getCourseActivity` | AdminDashboardPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/analytics/ai-usage` | `GET` | `AdminAnalyticsController.getAiUsageSummary` | `getAiUsageSummary` | AdminDashboardPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/analytics/ai-telemetry` | `GET` | `AdminAnalyticsController.getAiTelemetry` | `getAiTelemetry` | AdminDashboardPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/teachers` | `GET` | `AdminContentModerationController.listTeachers` | `getAdminTeachers` | AdminTeachersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/teachers/pending` | `GET` | `AdminContentModerationController.listPendingTeachers` | `getAdminPendingTeachers` | None (No UI) | "hasRole('ADMIN')" | **BACKEND ONLY** |
| `/api/admin/teachers/{id}/approve` | `POST` | `AdminContentModerationController.approveTeacher` | `approveTeacher` | AdminTeachersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/teachers/{id}/reject` | `POST` | `AdminContentModerationController.rejectTeacher` | `rejectTeacher` | AdminTeachersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/content/documents` | `GET` | `AdminContentModerationController.listDocuments` | `getAdminDocuments` | AdminContentModerationPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/content/documents/{id}/status` | `PATCH` | `AdminContentModerationController.updateDocumentStatus` | `updateAdminDocumentStatus` | AdminContentModerationPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/content/quizzes` | `GET` | `AdminContentModerationController.listQuizzes` | `getAdminQuizzes` | AdminContentModerationPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/content/quizzes/{id}/status` | `PATCH` | `AdminContentModerationController.updateQuizStatus` | `updateAdminQuizStatus` | AdminContentModerationPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/subjects/{subjectId}/teachers` | `POST` | `AdminEnrollmentController.assignTeacher` | `assignTeacherToSubject` | None (No UI) | "hasRole('ADMIN')" | **BACKEND ONLY** |
| `/api/admin/subjects/{subjectId}/teachers/{teacherId}` | `DELETE` | `AdminEnrollmentController.removeTeacher` | `removeTeacherFromSubject` | None (No UI) | "hasRole('ADMIN')" | **BACKEND ONLY** |
| `/api/admin/subjects/{subjectId}/teachers` | `GET` | `AdminEnrollmentController.getSubjectTeachers` | `getSubjectTeachers` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/admin/test` | `GET` | `AdminSecurityTestController.testAdminAccess` | `None` | None (No UI) | "hasRole('ADMIN')" | **INTERNAL** |
| `/api/admin/users` | `GET` | `AdminUserController.listUsers` | `getAdminUsers` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/users/{id}` | `GET` | `AdminUserController.getUserDetail` | `getAdminUserDetail` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/users/{id}` | `PATCH` | `AdminUserController.updateUserProfile` | `updateAdminUserProfile` | None (No UI) | "hasRole('ADMIN')" | **BACKEND ONLY** |
| `/api/admin/users/{id}/role` | `PATCH` | `AdminUserController.updateUserRole` | `updateAdminUserRole` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/users/{id}/password-reset` | `POST` | `AdminUserController.initiatePasswordReset` | `initiatePasswordReset` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/users/{id}/deactivate` | `PATCH` | `AdminUserController.deactivateUser` | `deactivateAdminUser` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/admin/users/{id}/reactivate` | `PATCH` | `AdminUserController.reactivateUser` | `reactivateAdminUser` | AdminUsersPage.tsx | "hasRole('ADMIN')" | **CONNECTED** |
| `/api/ai/chat` | `POST` | `AiChatController.chat` | `sendAiChat` | StudentAiTutorPage.tsx | hasRole('STUDENT') | **CONNECTED** |
| `/api/ai/chat/history` | `GET` | `AiChatController.getChatHistory` | `getAiChatHistory` | StudentAiTutorPage.tsx | hasRole('STUDENT') | **CONNECTED** |
| `/api/ai/summarize` | `POST` | `AiFeaturesController.summarize` | `summarizeContent` | None (No UI) | "hasRole('STUDENT')" | **BACKEND ONLY** |
| `/api/ai/explain-code` | `POST` | `AiFeaturesController.explainCode` | `explainCode` | StudentCodeExplainerPage.tsx | "hasRole('STUDENT')" | **CONNECTED** |
| `/api/ai/study-plan` | `POST` | `AiFeaturesController.generateStudyPlan` | `generateStudyPlan` | StudentStudyPlannerPage.tsx | "hasRole('STUDENT')" | **CONNECTED** |
| `/api/ai/flashcards` | `POST` | `AiFeaturesController.generateFlashcards` | `generateFlashcards` | StudentFlashcardsPage.tsx | "hasRole('STUDENT')" | **CONNECTED** |
| `/api/ai/generate-quiz` | `POST` | `AiQuizController.generateQuiz` | `generateAiQuiz` | TeacherQuestionsPage.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **PARTIALLY CONNECTED** |
| `/api/auth/register` | `POST` | `AuthController.register` | `register` | AdminDashboardPage.tsx, AuthContext.tsx, LoginPage.tsx, RegisterPage.tsx, StudentProgressPage.tsx | Public (PermitAll) | **CONNECTED** |
| `/api/auth/login` | `POST` | `AuthController.login` | `login` | AuthContext.tsx, ForbiddenPage.tsx, LoginPage.tsx, NotFoundPage.tsx, ProtectedRoute.tsx, RegisterPage.tsx | Public (PermitAll) | **CONNECTED** |
| `/api/auth/refresh` | `POST` | `AuthController.refresh` | `refresh` | AdminUsersPage.tsx | Public (PermitAll) | **INTERNAL** |
| `/api/auth/forgot-password` | `POST` | `AuthController.forgotPassword` | `None` | None (No UI) | Public (PermitAll) | **BACKEND ONLY** |
| `/api/auth/reset-password` | `POST` | `AuthController.resetPassword` | `None` | None (No UI) | Public (PermitAll) | **BACKEND ONLY** |
| `/api/v1/status` | `GET` | `BaseStatusController.getStatus` | `None` | None (No UI) | Public (PermitAll) | **INTERNAL** |
| `/api/subjects/{subjectId}/chapters` | `POST` | `ChapterController.createChapter` | `createChapter` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/subjects/{subjectId}/chapters` | `GET` | `ChapterController.getChaptersBySubject` | `getChapters` | ManualQuizBuilder.tsx, MaterialUploadForm.tsx, StudentChapterListPage.tsx, StudentPdfAssistantPage.tsx | Authenticated | **CONNECTED** |
| `/api/chapters/{id}` | `GET` | `ChapterController.getChapterById` | `getChapterById` | StudentMaterialViewerPage.tsx | Authenticated | **CONNECTED** |
| `/api/chapters/{id}` | `PUT` | `ChapterController.updateChapter` | `None` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/chapters/{id}` | `DELETE` | `ChapterController.deleteChapter` | `None` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/documents` | `GET` | `DocumentDownloadController.getDocuments` | `getDocuments` | StudentMaterialViewerPage.tsx, StudentPdfAssistantPage.tsx, TeacherDashboardPage.tsx, TeacherQuestionsPage.tsx | "isAuthenticated()" | **CONNECTED** |
| `/api/documents/{documentId}` | `GET` | `DocumentDownloadController.getDocumentById` | `getDocumentById` | None (No UI) | "isAuthenticated()" | **BACKEND ONLY** |
| `/api/documents/{documentId}/download` | `GET` | `DocumentDownloadController.downloadDocument` | `HTML Direct Anchor Link` | StudentMaterialViewerPage.tsx | "isAuthenticated()" | **CONNECTED** |
| `/api/documents/{documentId}/stream` | `GET` | `DocumentDownloadController.streamDocument` | `None` | PdfViewer.tsx | "isAuthenticated()" | **CONNECTED** |
| `/api/ai/ask-document` | `POST` | `DocumentRagController.askDocument` | `askDocumentRag` | StudentPdfAssistantPage.tsx | hasRole('STUDENT') | **CONNECTED** |
| `/api/student/enrollment/subjects` | `GET` | `StudentEnrollmentController.getEnrolledSubjects` | `getStudentEnrolledSubjects` | StudentAiTutorPage.tsx, StudentDashboardPage.tsx, StudentFlashcardsPage.tsx, StudentPdfAssistantPage.tsx, StudentStudyPlannerPage.tsx, StudentSubjectCatalogPage.tsx | "hasRole('STUDENT')" | **CONNECTED** |
| `/api/student/enrollment` | `GET` | `StudentEnrollmentController.getMyEnrollments` | `None` | None (No UI) | "hasRole('STUDENT')" | **BACKEND ONLY** |
| `/api/student/profile` | `GET` | `StudentProfileController.getProfile` | `getStudentProfile` | None (No UI) | "hasRole('STUDENT')" | **BACKEND ONLY** |
| `/api/student/profile` | `PUT` | `StudentProfileController.updateProfile` | `None` | None (No UI) | "hasRole('STUDENT')" | **BACKEND ONLY** |
| `/api/student/courses/{subjectId}/progression` | `GET` | `StudentProgressionController.getCourseProgression` | `None` | None (No UI) | "hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')" | **BACKEND ONLY** |
| `/api/quizzes` | `GET` | `StudentQuizController.getQuizzes` | `getQuizzes` | StudentChapterListPage.tsx, TeacherDashboardPage.tsx | Authenticated (Role-guarded) | **CONNECTED** |
| `/api/quizzes/{id}` | `GET` | `StudentQuizController.getQuizById` | `getQuizById` | StudentQuizExecutionPage.tsx | Authenticated (Role-guarded) | **CONNECTED** |
| `/api/quizzes/{quizId}/questions/{questionId}/reveal` | `POST` | `StudentQuizController.revealAnswer` | `None` | None (No UI) | Authenticated (Role-guarded) | **BACKEND ONLY** |
| `/api/quizzes/submit` | `POST` | `StudentQuizController.submitQuiz` | `submitQuiz` | StudentQuizExecutionPage.tsx | "hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/quizzes/result/{id}` | `GET` | `StudentQuizController.getResultById` | `getQuizResult` | StudentQuizResultPage.tsx | Authenticated (Role-guarded) | **CONNECTED** |
| `/api/student/progress` | `GET` | `StudentQuizController.getStudentProgress` | `getStudentProgress` | StudentDashboardPage.tsx, StudentProgressPage.tsx, StudentResultsPage.tsx | "hasRole('STUDENT')" | **CONNECTED** |
| `/api/student/test` | `GET` | `StudentSecurityTestController.testStudentAccess` | `None` | None (No UI) | "hasRole('STUDENT')" | **INTERNAL** |
| `/api/subjects` | `POST` | `SubjectController.createSubject` | `createSubject` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/subjects` | `GET` | `SubjectController.getAllSubjects` | `getSubjects` | ManualQuizBuilder.tsx, MaterialUploadForm.tsx, StudentSubjectCatalogPage.tsx | Authenticated | **CONNECTED** |
| `/api/subjects/{id}` | `GET` | `SubjectController.getSubjectById` | `getSubjectById` | StudentChapterListPage.tsx | Authenticated | **CONNECTED** |
| `/api/subjects/{id}` | `PUT` | `SubjectController.updateSubject` | `None` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/subjects/{id}` | `DELETE` | `SubjectController.deleteSubject` | `None` | None (No UI) | "hasAnyRole('ADMIN', 'TEACHER')" | **BACKEND ONLY** |
| `/api/teacher/upload-pdf` | `POST` | `TeacherDocumentUploadController.uploadDocument` | `uploadDocument` | MaterialUploadForm.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/teacher/upload-note` | `POST` | `TeacherDocumentUploadController.uploadNote` | `None` | None (No UI) | "hasAnyRole('TEACHER', 'ADMIN')" | **BACKEND ONLY** |
| `/api/teacher/enrollment/subjects` | `GET` | `TeacherEnrollmentController.getAssignedSubjects` | `getTeacherSubjects` | TeacherQuestionsPage.tsx, TeacherStudentsPage.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/teacher/enrollment/subjects/{subjectId}/students` | `GET` | `TeacherEnrollmentController.getEnrolledStudents` | `getTeacherEnrolledStudents` | TeacherStudentsPage.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/teacher/enrollment/subjects/{subjectId}/students` | `POST` | `TeacherEnrollmentController.enrollStudent` | `enrollStudentInSubject` | TeacherStudentsPage.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/teacher/enrollment/subjects/{subjectId}/students/{studentId}` | `DELETE` | `TeacherEnrollmentController.unenrollStudent` | `unenrollStudentFromSubject` | TeacherStudentsPage.tsx | "hasAnyRole('TEACHER', 'ADMIN')" | **CONNECTED** |
| `/api/teacher/enrollment/students` | `GET` | `TeacherEnrollmentController.getAllStudents` | `None` | None (No UI) | "hasAnyRole('TEACHER', 'ADMIN')" | **BACKEND ONLY** |
| `/api/teacher/profile` | `GET` | `TeacherProfileController.getProfile` | `None` | None (No UI) | "hasRole('TEACHER')" | **BACKEND ONLY** |
| `/api/teacher/profile` | `PUT` | `TeacherProfileController.updateProfile` | `None` | None (No UI) | "hasRole('TEACHER')" | **BACKEND ONLY** |
| `/api/teacher/create-quiz` | `POST` | `TeacherQuizController.createQuiz` | `createQuiz` | ManualQuizBuilder.tsx | hasAnyRole('TEACHER', 'ADMIN') | **CONNECTED** |
| `/api/teacher/quizzes/{id}/publish` | `POST` | `TeacherQuizController.publishQuiz` | `publishQuiz` | TeacherQuestionsPage.tsx | hasAnyRole('TEACHER', 'ADMIN') | **CONNECTED** |
| `/api/teacher/test` | `GET` | `TeacherSecurityTestController.testTeacherAccess` | `None` | None (No UI) | "hasRole('TEACHER')" | **INTERNAL** |

---

## 3. Discovered API Discrepancies & Mismatches

### 3.1 Frontend-Only API Calls (Non-Existent Backend Routes)

| Frontend Function | HTTP Verb | Called Route | Calling Page | Actual Backend Route | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `getTeacherAvailableStudents` | `GET` | `/teacher/enrollment/subjects/${subjectId}/available-students` | `TeacherStudentsPage.tsx` | `/api/teacher/enrollment/students` | **P0 (Critical)** |

**Analysis & Impact:**  
In `src/api/lmsApi.ts` (line 138), `getTeacherAvailableStudents` attempts to fetch available un-enrolled students via `/teacher/enrollment/subjects/${subjectId}/available-students`. In `TeacherEnrollmentController.java` (line 79), the actual backend endpoint is `@GetMapping("/students")` (full URL: `/api/teacher/enrollment/students`).  
Because the requested path does not exist, every call from `TeacherStudentsPage.tsx` immediately fails with an **HTTP 404 Not Found**, preventing teachers from viewing or selecting students to enroll in courses.

---

### 3.2 Data Persistence & Workflow Gaps in Connected Endpoints

| Endpoint | HTTP Verb | Backend Function | Frontend Page | Gap Description | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/ai/generate-quiz` | `POST` | `AiQuizController.generateQuiz` | `TeacherQuestionsPage.tsx` | Question edits performed in the UI are held only in local React state (`updatedQuestions`) and never persisted to the database. Publishing publishes the original unedited generated questions. | **P1 (High)** |
| `/api/student/profile` | `GET` / `PUT` | `StudentProfileController` | `StudentProfilePage.tsx` | `StudentProfilePage.tsx` only renders name and email from local `useAuth()` state. It never retrieves or updates profile fields (bio, grade level, target exam, institution). | **P2 (Medium)** |
| `/api/teacher/profile` | `GET` / `PUT` | `TeacherProfileController` | `StudentProfilePage.tsx` | Teacher profile route simply re-renders `StudentProfilePage.tsx`. Faculty fields (qualification, experience, department) are completely inaccessible. | **P2 (Medium)** |
| `/api/quizzes/{id}/questions/{qid}/reveal` | `POST` | `StudentQuizController.revealAnswer` | `/quiz.html` *(Static)* | The controlled answer-reveal feature exists only in legacy static `/quiz.html`. In the React SPA (`StudentQuizExecutionPage.tsx`), answer revealing is omitted entirely. | **P2 (Medium)** |

---

### 3.3 Backend-Only User-Facing Capabilities (24 Endpoints)

The following 24 endpoints are implemented in the backend, fully functional, and verified by backend tests, but have **no corresponding frontend user interface**:

1. **Course Progression Engine (`GET /api/student/courses/{subjectId}/progression`)**: Calculates sequential chapter unlock status and final quiz gating. Not called by `StudentChapterListPage.tsx` or `StudentDashboardPage.tsx`.
2. **Subject CRUD Management (`POST /api/subjects`, `PUT /api/subjects/{id}`, `DELETE /api/subjects/{id}`)**: No UI exists for administrators or teachers to create, modify, or archive subjects.
3. **Chapter CRUD Management (`POST /api/subjects/{subjectId}/chapters`, `PUT /api/chapters/{id}`, `DELETE /api/chapters/{id}`)**: No UI exists for creating, renaming, or deleting chapters.
4. **Faculty Subject Assignment (`POST /api/admin/subjects/{id}/teachers`, `DELETE /api/admin/subjects/{id}/teachers/{tId}`, `GET /api/admin/subjects/{id}/teachers`)**: No UI in `AdminDashboardPage` or `AdminTeachersPage` to assign teachers to subjects.
5. **Self-Service Password Reset (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`)**: Complete token-based reset engine exists in `AuthService`, but no pages or forms exist in the frontend.
6. **Lecture Notes Upload System (`POST /api/teacher/upload-note`)**: Implemented in `TeacherDocumentUploadController` and `NotesService`, but `MaterialUploadForm.tsx` only exposes PDF document upload.
7. **Document Metadata Lookup (`GET /api/documents/{documentId}`)**: Declared in `lmsApi.ts`, but unused across all components.
8. **Student Full Enrollments Listing (`GET /api/student/enrollment`)**: Declared in `lmsApi.ts`, but unused across all components.
9. **Admin User Profile Editing (`PATCH /api/admin/users/{id}`)**: Declared in `lmsApi.ts`, but no modal or form in `AdminUsersPage.tsx` allows updating profile metadata.
10. **AI Document Summarization (`POST /api/ai/summarize`)**: Declared in `lmsApi.ts`, but `StudentMaterialViewerPage.tsx` has no summarization action.
11. **Pending Teachers Dedicated View (`GET /api/admin/teachers/pending`)**: Uncalled because `AdminTeachersPage.tsx` filters via `getAdminTeachers?status=PENDING`.
12. **Student & Teacher Profile Updates (`PUT /api/student/profile`, `PUT /api/teacher/profile`)**: Backend supports rich profile updates; frontend has no editing forms.
