import apiClient from './axios';
import { ApiResponse } from '../types/auth';
import {
  SubjectDTO,
  CreateSubjectRequest,
  ChapterDTO,
  CreateChapterRequest,
  DocumentDTO,
  NoteDTO,
  StudentQuizDTO,
  QuizSubmissionRequest,
  StudentQuizResultDTO,
  StudentProgressDTO,
  CreateQuizRequest,
  TeacherSubjectDTO,
  EnrolledSubjectDTO,
  StudentSummaryDTO,
  EnrollmentDTO,
  AssignTeacherRequest,
  EnrollStudentRequest,
  GenerateQuizRequest,
  GeneratedQuizResponse,
  AiChatHistoryDTO,
  RagSourceDTO,
  SummarizeContentRequest,
  SummarizeResponse,
  SavedSummaryDTO,
  CodeExplainerRequest,
  CodeExplainerResponse,
  StudyPlanRequest,
  StudyPlanResponse,
  FlashcardGenerateRequest,
  FlashcardGenerateResponse,
  CourseProgressionDTO,
  UpdateQuestionRequest,
  TeacherQuestionDTO,
  TeacherQuizDTO,
  TeacherProfileDTO,
  StudentProfileDTO,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from '../types/lms';

// Subject APIs
export const getSubjects = async (): Promise<SubjectDTO[]> => {
  const res = await apiClient.get<ApiResponse<SubjectDTO[]>>('/subjects');
  return res.data.data || [];
};

export const getSubjectById = async (id: string): Promise<SubjectDTO> => {
  const res = await apiClient.get<ApiResponse<SubjectDTO>>(`/subjects/${id}`);
  return res.data.data;
};

export const createSubject = async (data: CreateSubjectRequest): Promise<SubjectDTO> => {
  const res = await apiClient.post<ApiResponse<SubjectDTO>>('/subjects', data);
  return res.data.data;
};

export const updateSubject = async (id: string, data: CreateSubjectRequest): Promise<SubjectDTO> => {
  const res = await apiClient.put<ApiResponse<SubjectDTO>>(`/subjects/${id}`, data);
  return res.data.data;
};

export const deleteSubject = async (id: string): Promise<void> => {
  await apiClient.delete<ApiResponse<void>>(`/subjects/${id}`);
};

// Chapter APIs
export const getChapters = async (subjectId: string): Promise<ChapterDTO[]> => {
  const res = await apiClient.get<ApiResponse<ChapterDTO[]>>(`/subjects/${subjectId}/chapters`);
  return res.data.data || [];
};

export const getChapterById = async (id: string): Promise<ChapterDTO> => {
  const res = await apiClient.get<ApiResponse<ChapterDTO>>(`/chapters/${id}`);
  return res.data.data;
};

export const createChapter = async (subjectId: string, data: CreateChapterRequest): Promise<ChapterDTO> => {
  const res = await apiClient.post<ApiResponse<ChapterDTO>>(`/subjects/${subjectId}/chapters`, data);
  return res.data.data;
};

export const updateChapter = async (id: string, data: CreateChapterRequest): Promise<ChapterDTO> => {
  const res = await apiClient.put<ApiResponse<ChapterDTO>>(`/chapters/${id}`, data);
  return res.data.data;
};

export const deleteChapter = async (id: string): Promise<void> => {
  await apiClient.delete<ApiResponse<void>>(`/chapters/${id}`);
};

// Document APIs
export const getDocuments = async (subjectId?: string, chapterId?: string): Promise<DocumentDTO[]> => {
  const params: Record<string, string> = {};
  if (subjectId) params.subjectId = subjectId;
  if (chapterId) params.chapterId = chapterId;
  const res = await apiClient.get<ApiResponse<DocumentDTO[]>>('/documents', { params });
  return res.data.data || [];
};

export const getDocumentById = async (id: string): Promise<DocumentDTO> => {
  const res = await apiClient.get<ApiResponse<DocumentDTO>>(`/documents/${id}`);
  return res.data.data;
};

// Student Quiz APIs
export const getQuizzes = async (subjectId?: string, chapterId?: string): Promise<StudentQuizDTO[]> => {
  const params: Record<string, string> = {};
  if (subjectId) params.subjectId = subjectId;
  if (chapterId) params.chapterId = chapterId;
  const res = await apiClient.get<ApiResponse<StudentQuizDTO[]>>('/quizzes', { params });
  return res.data.data || [];
};

export const getQuizById = async (id: string): Promise<StudentQuizDTO> => {
  const res = await apiClient.get<ApiResponse<StudentQuizDTO>>(`/quizzes/${id}`);
  return res.data.data;
};

export const submitQuiz = async (data: QuizSubmissionRequest): Promise<StudentQuizResultDTO> => {
  const res = await apiClient.post<ApiResponse<StudentQuizResultDTO>>('/quizzes/submit', data);
  return res.data.data;
};

export const getQuizResult = async (id: string): Promise<StudentQuizResultDTO> => {
  const res = await apiClient.get<ApiResponse<StudentQuizResultDTO>>(`/quizzes/result/${id}`);
  return res.data.data;
};

export const getStudentProgress = async (): Promise<StudentProgressDTO> => {
  const res = await apiClient.get<ApiResponse<StudentProgressDTO>>('/student/progress');
  return res.data.data;
};

export const getStudentProfile = async (): Promise<StudentProfileDTO> => {
  const res = await apiClient.get<ApiResponse<StudentProfileDTO>>('/student/profile');
  return res.data.data;
};

export const updateStudentProfile = async (data: StudentProfileDTO): Promise<StudentProfileDTO> => {
  const res = await apiClient.put<ApiResponse<StudentProfileDTO>>('/student/profile', data);
  return res.data.data;
};

export const getTeacherProfile = async (): Promise<TeacherProfileDTO> => {
  const res = await apiClient.get<ApiResponse<TeacherProfileDTO>>('/teacher/profile');
  return res.data.data;
};

export const updateTeacherProfile = async (data: TeacherProfileDTO): Promise<TeacherProfileDTO> => {
  const res = await apiClient.put<ApiResponse<TeacherProfileDTO>>('/teacher/profile', data);
  return res.data.data;
};

// Teacher APIs
export const uploadDocument = async (formData: FormData): Promise<DocumentDTO> => {
  const res = await apiClient.post<ApiResponse<DocumentDTO>>('/teacher/upload-pdf', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
};

export const uploadNote = async (formData: FormData): Promise<NoteDTO> => {
  const res = await apiClient.post<ApiResponse<NoteDTO>>('/teacher/upload-note', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
};

export const getTeacherNotes = async (): Promise<NoteDTO[]> => {
  const res = await apiClient.get<ApiResponse<NoteDTO[]>>('/teacher/notes');
  return res.data.data || [];
};

export const getNotes = async (subjectId?: string, chapterId?: string): Promise<NoteDTO[]> => {
  const params: Record<string, string> = {};
  if (subjectId) params.subjectId = subjectId;
  if (chapterId) params.chapterId = chapterId;
  const res = await apiClient.get<ApiResponse<NoteDTO[]>>('/notes', { params });
  return res.data.data || [];
};

export const getNoteById = async (id: string): Promise<NoteDTO> => {
  const res = await apiClient.get<ApiResponse<NoteDTO>>(`/notes/${id}`);
  return res.data.data;
};

export const createQuiz = async (data: CreateQuizRequest): Promise<any> => {
  const res = await apiClient.post<ApiResponse<any>>('/teacher/create-quiz', data);
  return res.data.data;
};

// Teacher Enrollment APIs
export const getTeacherSubjects = async (): Promise<TeacherSubjectDTO[]> => {
  const res = await apiClient.get<ApiResponse<TeacherSubjectDTO[]>>('/teacher/enrollment/subjects');
  return res.data.data || [];
};

export const getTeacherEnrolledStudents = async (subjectId: string): Promise<StudentSummaryDTO[]> => {
  const res = await apiClient.get<ApiResponse<StudentSummaryDTO[]>>(`/teacher/enrollment/subjects/${subjectId}/students`);
  return res.data.data || [];
};

export const getTeacherAvailableStudents = async (_subjectId?: string): Promise<StudentSummaryDTO[]> => {
  const res = await apiClient.get<ApiResponse<StudentSummaryDTO[]>>('/teacher/enrollment/students');
  return res.data.data || [];
};

export const enrollStudentInSubject = async (subjectId: string, data: EnrollStudentRequest): Promise<EnrollmentDTO> => {
  const res = await apiClient.post<ApiResponse<EnrollmentDTO>>(`/teacher/enrollment/subjects/${subjectId}/students`, data);
  return res.data.data;
};

export const unenrollStudentFromSubject = async (subjectId: string, studentId: string): Promise<void> => {
  await apiClient.delete(`/teacher/enrollment/subjects/${subjectId}/students/${studentId}`);
};

// Student Enrollment APIs
export const getStudentEnrolledSubjects = async (): Promise<EnrolledSubjectDTO[]> => {
  const res = await apiClient.get<ApiResponse<EnrolledSubjectDTO[]>>('/student/enrollment/subjects');
  return res.data.data || [];
};

// Student Course Progression APIs
export const getCourseProgression = async (subjectId: string): Promise<CourseProgressionDTO> => {
  const res = await apiClient.get<ApiResponse<CourseProgressionDTO>>(`/student/courses/${subjectId}/progression`);
  return res.data.data;
};

// Admin Subject Assignment APIs
export const assignTeacherToSubject = async (subjectId: string, data: AssignTeacherRequest): Promise<TeacherSubjectDTO> => {
  const res = await apiClient.post<ApiResponse<TeacherSubjectDTO>>(`/admin/subjects/${subjectId}/teachers`, data);
  return res.data.data;
};

export const removeTeacherFromSubject = async (subjectId: string, teacherId: string): Promise<void> => {
  await apiClient.delete(`/admin/subjects/${subjectId}/teachers/${teacherId}`);
};

export const getSubjectTeachers = async (subjectId: string): Promise<TeacherProfileDTO[]> => {
  const res = await apiClient.get<ApiResponse<TeacherProfileDTO[]>>(`/admin/subjects/${subjectId}/teachers`);
  return res.data.data || [];
};

// Week 12: AI Quiz Generator APIs
export const generateAiQuiz = async (data: GenerateQuizRequest): Promise<GeneratedQuizResponse> => {
  const res = await apiClient.post<ApiResponse<GeneratedQuizResponse>>('/ai/generate-quiz', data);
  return res.data.data;
};

export const getTeacherQuizById = async (quizId: string): Promise<TeacherQuizDTO> => {
  const res = await apiClient.get<ApiResponse<TeacherQuizDTO>>(`/teacher/quizzes/${quizId}`);
  return res.data.data;
};

export const updateQuizQuestion = async (
  quizId: string,
  questionId: string,
  data: UpdateQuestionRequest
): Promise<TeacherQuestionDTO> => {
  const res = await apiClient.put<ApiResponse<TeacherQuestionDTO>>(`/teacher/quizzes/${quizId}/questions/${questionId}`, data);
  return res.data.data;
};

export const deleteQuizQuestion = async (quizId: string, questionId: string): Promise<void> => {
  await apiClient.delete(`/teacher/quizzes/${quizId}/questions/${questionId}`);
};

export const publishQuiz = async (quizId: string): Promise<TeacherQuizDTO> => {
  const res = await apiClient.post<ApiResponse<TeacherQuizDTO>>(`/teacher/quizzes/${quizId}/publish`);
  return res.data.data;
};

// Authentication & Self-Service Password Recovery APIs (GAP-04)
export const forgotPassword = async (data: ForgotPasswordRequest): Promise<void> => {
  await apiClient.post<ApiResponse<void>>('/auth/forgot-password', data);
};

export const resetPassword = async (data: ResetPasswordRequest): Promise<void> => {
  await apiClient.post<ApiResponse<void>>('/auth/reset-password', data);
};

// Week 12: AI Chat & Tutor APIs
export const sendAiChat = async (message: string, conversationId?: string, subjectName?: string): Promise<{ conversationId: string; userMessage: string; aiResponse: string; timestamp: string; fallback: boolean }> => {
  const res = await apiClient.post<ApiResponse<{ conversationId: string; userMessage: string; aiResponse: string; timestamp: string; fallback: boolean }>>('/ai/chat', {
    message,
    conversationId,
    subjectName,
  });
  return res.data.data;
};

export const getAiChatHistory = async (conversationId?: string): Promise<AiChatHistoryDTO[]> => {
  const params: Record<string, string> = {};
  if (conversationId) params.conversationId = conversationId;
  const res = await apiClient.get<ApiResponse<AiChatHistoryDTO[]>>('/ai/chat/history', { params });
  return res.data.data || [];
};

// Week 12: RAG PDF Assistant APIs
export const askDocumentRag = async (documentId: string, question: string): Promise<{ documentId: string; question: string; answer: string; sources: RagSourceDTO[]; fallback: boolean; timestamp: string }> => {
  const res = await apiClient.post<ApiResponse<{ documentId: string; question: string; answer: string; sources: RagSourceDTO[]; fallback: boolean; timestamp: string }>>('/ai/ask-document', {
    documentId,
    question,
  });
  return res.data.data;
};

export const getDocumentRagHistory = async (documentId: string): Promise<AiChatHistoryDTO[]> => {
  const res = await apiClient.get<ApiResponse<AiChatHistoryDTO[]>>('/ai/ask-document/history', {
    params: { documentId },
  });
  return res.data.data || [];
};

// Week 12: Supplemental AI Learning APIs
export const summarizeContent = async (data: SummarizeContentRequest): Promise<SummarizeResponse> => {
  const res = await apiClient.post<ApiResponse<SummarizeResponse>>('/ai/summarize', data);
  return res.data.data;
};

export const getSummaryHistory = async (params?: { documentId?: string; chapterId?: string }): Promise<SavedSummaryDTO[]> => {
  const res = await apiClient.get<ApiResponse<SavedSummaryDTO[]>>('/ai/summarize/history', { params });
  return res.data.data || [];
};

export const explainCode = async (data: CodeExplainerRequest): Promise<CodeExplainerResponse> => {
  const res = await apiClient.post<ApiResponse<CodeExplainerResponse>>('/ai/explain-code', data);
  return res.data.data;
};

export const generateStudyPlan = async (data: StudyPlanRequest): Promise<StudyPlanResponse> => {
  const res = await apiClient.post<ApiResponse<StudyPlanResponse>>('/ai/study-plan', data);
  return res.data.data;
};

export const generateFlashcards = async (data: FlashcardGenerateRequest): Promise<FlashcardGenerateResponse> => {
  const res = await apiClient.post<ApiResponse<FlashcardGenerateResponse>>('/ai/flashcards', data);
  return res.data.data;
};

// ==========================================
// Week 13: Admin Governance & Analytics APIs
// ==========================================

// User Management
export const getAdminUsers = async (params?: {
  role?: string;
  enabled?: boolean;
  search?: string;
  page?: number;
  size?: number;
}): Promise<{ content: import('../types/lms').AdminUserDTO[]; totalElements: number; totalPages: number }> => {
  const res = await apiClient.get<ApiResponse<any>>('/admin/users', { params });
  return res.data.data;
};

export const getAdminUserDetail = async (id: string): Promise<import('../types/lms').AdminUserDetailDTO> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').AdminUserDetailDTO>>(`/admin/users/${id}`);
  return res.data.data;
};

export const updateAdminUserProfile = async (id: string, data: import('../types/lms').UpdateUserProfileRequest): Promise<import('../types/lms').AdminUserDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminUserDTO>>(`/admin/users/${id}`, data);
  return res.data.data;
};

export const updateAdminUserRole = async (id: string, role: string): Promise<import('../types/lms').AdminUserDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminUserDTO>>(`/admin/users/${id}/role`, { role });
  return res.data.data;
};

export const initiatePasswordReset = async (id: string): Promise<import('../types/lms').PasswordResetResponse> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').PasswordResetResponse>>(`/admin/users/${id}/password-reset`);
  return res.data.data;
};

export const deactivateAdminUser = async (id: string): Promise<import('../types/lms').AdminUserDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminUserDTO>>(`/admin/users/${id}/deactivate`);
  return res.data.data;
};

export const reactivateAdminUser = async (id: string): Promise<import('../types/lms').AdminUserDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminUserDTO>>(`/admin/users/${id}/reactivate`);
  return res.data.data;
};

// Platform Analytics
export const getPlatformSummary = async (): Promise<import('../types/lms').PlatformSummaryDTO> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').PlatformSummaryDTO>>('/admin/analytics/summary');
  return res.data.data;
};

export const getUserActivityTrends = async (): Promise<import('../types/lms').UserActivityTrendDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').UserActivityTrendDTO[]>>('/admin/analytics/user-activity');
  return res.data.data;
};

export const getCourseActivity = async (): Promise<import('../types/lms').CourseActivityDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').CourseActivityDTO[]>>('/admin/analytics/course-activity');
  return res.data.data;
};

export const getAiUsageSummary = async (): Promise<import('../types/lms').AiUsageSummaryDTO> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').AiUsageSummaryDTO>>('/admin/analytics/ai-usage');
  return res.data.data;
};

export const getAiTelemetry = async (page = 0, size = 10): Promise<{ content: import('../types/lms').AiTelemetryRecord[]; totalElements: number; totalPages: number }> => {
  const res = await apiClient.get<ApiResponse<any>>('/admin/analytics/ai-telemetry', { params: { page, size } });
  return res.data.data;
};

// Teacher Verification
export const getAdminTeachers = async (status?: string): Promise<import('../types/lms').TeacherVerificationDTO[]> => {
  const params: Record<string, string> = {};
  if (status) params.status = status;
  const res = await apiClient.get<ApiResponse<import('../types/lms').TeacherVerificationDTO[]>>('/admin/teachers', { params });
  return res.data.data;
};

export const getAdminPendingTeachers = async (): Promise<import('../types/lms').TeacherVerificationDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').TeacherVerificationDTO[]>>('/admin/teachers/pending');
  return res.data.data;
};

export const approveTeacher = async (id: string): Promise<import('../types/lms').TeacherVerificationDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').TeacherVerificationDTO>>(`/admin/teachers/${id}/approve`);
  return res.data.data;
};

export const rejectTeacher = async (id: string, reason?: string): Promise<import('../types/lms').TeacherVerificationDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').TeacherVerificationDTO>>(`/admin/teachers/${id}/reject`, { reason });
  return res.data.data;
};

// Content Moderation
export const getAdminDocuments = async (active?: boolean): Promise<import('../types/lms').AdminDocumentDTO[]> => {
  const params: Record<string, boolean> = {};
  if (active !== undefined) params.active = active;
  const res = await apiClient.get<ApiResponse<import('../types/lms').AdminDocumentDTO[]>>('/admin/content/documents', { params });
  return res.data.data;
};

export const updateAdminDocumentStatus = async (id: string, active: boolean): Promise<import('../types/lms').AdminDocumentDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminDocumentDTO>>(`/admin/content/documents/${id}/status`, { active });
  return res.data.data;
};

export const getAdminQuizzes = async (status?: string): Promise<import('../types/lms').AdminQuizDTO[]> => {
  const params: Record<string, string> = {};
  if (status) params.status = status;
  const res = await apiClient.get<ApiResponse<import('../types/lms').AdminQuizDTO[]>>('/admin/content/quizzes', { params });
  return res.data.data;
};

export const updateAdminQuizStatus = async (id: string, status?: string, active?: boolean): Promise<import('../types/lms').AdminQuizDTO> => {
  const res = await apiClient.patch<ApiResponse<import('../types/lms').AdminQuizDTO>>(`/admin/content/quizzes/${id}/status`, { status, active });
  return res.data.data;
};

// ==========================================
// MILESTONE 16.4: REMEDIATION APIS
// ==========================================

// GAP-10: Single-question answer reveal practice mode
export const revealAnswer = async (
  quizId: string,
  questionId: string,
  selectedOption: string
): Promise<import('../types/lms').RevealAnswerResponseDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').RevealAnswerResponseDTO>>(
    `/quizzes/${quizId}/questions/${questionId}/reveal`,
    { selectedOption }
  );
  return res.data.data;
};

// GAP-15: Student curriculum self-enrollment
export const selfEnrollStudent = async (subjectId: string): Promise<import('../types/lms').EnrollmentDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').EnrollmentDTO>>(`/student/enrollment/subjects/${subjectId}`);
  return res.data.data;
};

// EXT-03: Student Flashcard Persistence
export const getSavedFlashcards = async (): Promise<import('../types/lms').StudentFlashcardDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').StudentFlashcardDTO[]>>('/student/flashcards');
  return res.data.data;
};

export const saveFlashcard = async (
  data: import('../types/lms').CreateFlashcardRequest
): Promise<import('../types/lms').StudentFlashcardDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').StudentFlashcardDTO>>('/student/flashcards', data);
  return res.data.data;
};

export const deleteFlashcard = async (id: string): Promise<void> => {
  await apiClient.delete(`/student/flashcards/${id}`);
};

// EXT-04: Student Code Explanation History Persistence
export const getCodeExplanations = async (): Promise<import('../types/lms').CodeExplanationRecordDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').CodeExplanationRecordDTO[]>>('/student/code-explanations');
  return res.data.data;
};

export const saveCodeExplanation = async (
  data: import('../types/lms').SaveCodeExplanationRequest
): Promise<import('../types/lms').CodeExplanationRecordDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').CodeExplanationRecordDTO>>('/student/code-explanations', data);
  return res.data.data;
};

// EXT-05: Student Study Plan Persistence
export const getSavedStudyPlans = async (): Promise<import('../types/lms').StudentStudyPlanDTO[]> => {
  const res = await apiClient.get<ApiResponse<import('../types/lms').StudentStudyPlanDTO[]>>('/student/study-plans');
  return res.data.data;
};

export const saveStudyPlan = async (
  data: import('../types/lms').SaveStudyPlanRequest
): Promise<import('../types/lms').StudentStudyPlanDTO> => {
  const res = await apiClient.post<ApiResponse<import('../types/lms').StudentStudyPlanDTO>>('/student/study-plans', data);
  return res.data.data;
};

export const deleteStudyPlan = async (id: string): Promise<void> => {
  await apiClient.delete(`/student/study-plans/${id}`);
};


