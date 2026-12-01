export interface SubjectDTO {
  id: string;
  name: string;
  code: string;
  description?: string;
  createdAt?: string;
}

export interface CreateSubjectRequest {
  name: string;
  code: string;
  description?: string;
}

export interface ChapterDTO {
  id: string;
  title: string;
  chapterNumber: number;
  description?: string;
  subjectId: string;
  subjectName?: string;
  createdAt?: string;
}

export interface CreateChapterRequest {
  title: string;
  chapterNumber: number;
  description?: string;
}

export interface DocumentDTO {
  id: string;
  originalFileName: string;
  storedFileName: string;
  fileSize: number;
  contentType: string;
  teacherId?: string;
  teacherEmail?: string;
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterTitle?: string;
  processingStatus?: string;
  extractedText?: string;
  createdAt?: string;
}

export interface NoteDTO {
  id: string;
  title: string;
  content?: string;
  teacherId?: string;
  teacherEmail?: string;
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterTitle?: string;
  documentId?: string;
  documentFileName?: string;
  createdAt?: string;
}

export interface StudentQuestionDTO {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
}

export interface StudentQuizDTO {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterTitle?: string;
  totalMarks: number;
  quizType?: string;
  status?: string;
  isPublished?: boolean;
  passingScorePercentage?: number;
  createdById?: string;
  createdByEmail?: string;
  questions?: StudentQuestionDTO[];
  createdAt?: string;
}

export interface QuestionAnswerRequest {
  questionId: string;
  selectedAnswer: string;
}

export interface QuizSubmissionRequest {
  quizId: string;
  answers: QuestionAnswerRequest[];
}

export interface StudentQuizResultDTO {
  id: string;
  quizId: string;
  quizTitle: string;
  studentId: string;
  studentEmail: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctAnswers: number;
  wrongAnswers: number;
  isPassed?: boolean;
  passingScorePercentage?: number;
  attemptedAt: string;
}

export interface StudentProgressDTO {
  studentId: string;
  studentEmail: string;
  totalQuizzesAttempted: number;
  totalQuizzesCompleted: number;
  averageScore: number;
  averagePercentage: number;
  highestScore: number;
  totalCorrectAnswers: number;
  totalWrongAnswers: number;
  recentAttempts: StudentQuizResultDTO[];
}

export interface CreateQuestionRequest {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  marks?: number;
}

export interface CreateQuizRequest {
  title: string;
  description?: string;
  subjectId?: string;
  chapterId?: string;
  quizType?: string;
  status?: string;
  isPublished?: boolean;
  passingScorePercentage?: number;
  questions: CreateQuestionRequest[];
}

export type EnrollmentStatus = 'ACTIVE' | 'INACTIVE';

export interface TeacherSubjectDTO {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectDescription?: string;
  chapterCount: number;
  assignedAt: string;
}

export interface EnrolledSubjectDTO {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectDescription?: string;
  chapterCount: number;
  status: EnrollmentStatus;
  enrolledAt: string;
  teacherFirstName?: string;
  teacherLastName?: string;
  teacherEmail?: string;
}

export interface StudentSummaryDTO {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  department?: string;
  enrollmentNumber?: string;
  enrolledAt?: string;
  status?: EnrollmentStatus;
}

export interface EnrollmentDTO {
  id: string;
  studentId: string;
  studentEmail: string;
  studentFirstName?: string;
  studentLastName?: string;
  enrollmentNumber?: string;
  subjectId: string;
  subjectName: string;
  status: EnrollmentStatus;
  enrolledAt: string;
}

export interface AssignTeacherRequest {
  teacherId: string;
}

export interface EnrollStudentRequest {
  studentId: string;
}

// Week 12: AI Quiz Generator Types
export interface GenerateQuizRequest {
  documentId: string;
  questionCount?: number;
  difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  quizTitle?: string;
  teacherPriorities?: string;
  customInstructions?: string;
}

export interface GeneratedQuizQuestionDto {
  id?: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  explanation?: string;
  marks?: number;
  source?: string;
}

export interface GeneratedQuizResponse {
  quizId: string;
  title: string;
  description?: string;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
  documentId: string;
  documentFileName: string;
  status: string;
  isPublished: boolean;
  passingScorePercentage: number;
  totalMarks: number;
  questionsCount: number;
  questions: GeneratedQuizQuestionDto[];
  createdAt: string;
}

export interface UpdateQuestionRequest {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  explanation?: string;
  marks?: number;
}

export interface TeacherQuestionDTO {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  marks: number;
  explanation?: string;
  source?: string;
}

export interface TeacherQuizDTO {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterTitle?: string;
  totalMarks: number;
  quizType: 'CHAPTER_QUIZ' | 'FINAL_COURSE_QUIZ';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  isPublished: boolean;
  passingScorePercentage: number;
  teacherPriorities?: string;
  customInstructions?: string;
  createdById?: string;
  createdByEmail?: string;
  questions: TeacherQuestionDTO[];
  createdAt: string;
}

export interface StudentProfileDTO {
  id?: string;
  userId?: string;
  email?: string;
  firstName: string;
  lastName: string;
  enrollmentNumber?: string;
  department?: string;
}

export interface TeacherProfileDTO {
  id?: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  department?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

// Week 12: AI Chat & Tutor Types
export interface AiChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  error?: boolean;
}

export interface AiChatHistoryDTO {
  id: string;
  conversationId: string;
  userMessage: string;
  aiResponse: string;
  createdAt: string;
}

// Week 12: RAG PDF Assistant Types
export interface RagSourceDTO {
  documentId?: string;
  documentTitle?: string;
  chunkIndex?: number;
  text: string;
  similarity?: number;
}

export interface AskDocumentRequest {
  documentId: string;
  question: string;
}

export interface AskDocumentResponse {
  answer: string;
  sources?: RagSourceDTO[];
}

// Week 12: Flashcard Types
export interface FlashcardItem {
  id: string;
  question: string;
  answer: string;
  subjectId?: string;
  chapterId?: string;
}

export interface FlashcardGenerateRequest {
  content: string;
  cardCount?: number;
}

export interface FlashcardDto {
  question: string;
  answer: string;
}

export interface FlashcardGenerateResponse {
  flashcards: FlashcardDto[];
}

// Week 12: AI Study Planner Types
export interface StudyPlanRequest {
  examDate: string;
  subjects: string[];
  availableHoursPerDay: number;
}

export interface StudyPlanTask {
  subject: string;
  topic: string;
  hours: number;
}

export interface DailyScheduleItem {
  date: string;
  tasks: StudyPlanTask[];
}

export interface StudyPlanResponse {
  examDate: string;
  daysRemaining: number;
  availableHoursPerDay: number;
  plan: DailyScheduleItem[];
}

// Week 12: AI Code Explainer Types
export interface CodeVariableItem {
  name: string;
  type?: string;
  purpose: string;
}

export interface CodeExplainerRequest {
  code: string;
  language?: string;
}

export interface CodeExplainerResponse {
  purpose: string;
  stepByStepLogic: string[];
  variables?: string[];
  methods?: string[];
  controlFlow?: string;
  algorithm?: string;
  timeComplexity: string;
  spaceComplexity: string;
  potentialImprovements?: string[];
}

// Week 12: AI Summarizer Types
export interface SummarizeContentRequest {
  content: string;
  maxLength?: number;
  documentId?: string;
  chapterId?: string;
  title?: string;
}

export interface SummarizeResponse {
  summary: string;
  keyTakeaways?: string[];
  keywords?: string[];
}

export interface SavedSummaryDTO {
  id: string;
  documentId?: string | null;
  chapterId?: string | null;
  title: string;
  summary: string;
  keyTakeaways?: string[];
  keywords?: string[];
  createdAt: string;
}

// Week 13: Admin Governance & Analytics Types
export type RoleType = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type TeacherVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminUserDTO {
  id: string;
  email: string;
  role: RoleType;
  enabled: boolean;
  accountNonLocked: boolean;
  createdAt: string;
  updatedAt: string;
  firstName?: string;
  lastName?: string;
  department?: string;
  enrollmentNumber?: string;
  teacherVerificationStatus?: TeacherVerificationStatus;
}

export interface AdminUserDetailDTO extends AdminUserDTO {
  rejectionReason?: string;
  enrolledSubjectsCount: number;
  assignedSubjectsCount: number;
  completedQuizzesCount: number;
  createdQuizzesCount: number;
  uploadedDocumentsCount: number;
}

export interface UpdateUserProfileRequest {
  firstName?: string;
  lastName?: string;
  department?: string;
  enrollmentNumber?: string;
}

export interface PasswordResetResponse {
  message: string;
  userId: string;
  expiryDate: string;
  initiated: boolean;
}

export interface PlatformSummaryDTO {
  totalUsers: number;
  activeUsers: number;
  deactivatedUsers: number;
  studentsCount: number;
  teachersCount: number;
  adminsCount: number;
  totalSubjects: number;
  totalChapters: number;
  totalDocuments: number;
  activeDocuments: number;
  totalQuizzes: number;
  publishedQuizzes: number;
  draftQuizzes: number;
  completedQuizAttempts: number;
  passedQuizAttempts: number;
  averageQuizScore: number;
  totalActiveEnrollments: number;
}

export interface UserActivityTrendDTO {
  date: string;
  registrationsCount: number;
}

export interface CourseActivityDTO {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  enrolledStudentsCount: number;
  chaptersCount: number;
  quizzesCount: number;
  documentsCount: number;
}

export interface AiUsageSummaryDTO {
  totalOperations: number;
  successfulOperations: number;
  failedOperations: number;
  successRatePercentage: number;
  averageLatencyMs: number;
  totalTokens: number;
  estimatedCostUsd: number;
  operationsByFeature: Record<string, number>;
  operationsByStatus: Record<string, number>;
}

export interface AiTelemetryRecord {
  id: string;
  operationId: string;
  feature: string;
  provider: string;
  model: string;
  userId?: string;
  userEmail?: string;
  startTime: string;
  completionTime: string;
  executionLatencyMs: number;
  status: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  usageProvenance: string;
  estimatedCostUsd?: number;
  errorMessage?: string;
  createdAt: string;
}

export interface TeacherVerificationDTO {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  department?: string;
  status: TeacherVerificationStatus;
  rejectionReason?: string;
  registeredAt: string;
}

export interface AdminDocumentDTO {
  id: string;
  originalFileName: string;
  fileSize: number;
  contentType: string;
  teacherEmail: string;
  subjectName: string;
  active: boolean;
  processingStatus: string;
  createdAt: string;
}

export interface AdminQuizDTO {
  id: string;
  title: string;
  subjectName: string;
  status: string;
  isPublished: boolean;
  totalMarks: number;
  creatorEmail: string;
  createdAt: string;
}

// Milestone 16.4: Answer Reveal Practice Mode DTO
export interface RevealAnswerResponseDTO {
  questionId: string;
  selectedOption: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
}

// Milestone 16.4: Student Flashcard Persistence Types (EXT-03)
export interface StudentFlashcardDTO {
  id: string;
  deckTitle: string;
  question: string;
  answer: string;
  createdAt: string;
}

export interface CreateFlashcardRequest {
  deckTitle: string;
  question: string;
  answer: string;
}

// Milestone 16.4: Student Code Explanation History Types (EXT-04)
export interface CodeExplanationRecordDTO {
  id: string;
  language?: string;
  codeSnippet: string;
  summary?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  explanationJson?: string;
  createdAt: string;
}

export interface SaveCodeExplanationRequest {
  language?: string;
  codeSnippet: string;
  summary?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  explanationJson?: string;
}

// Milestone 16.4: Student Study Plan Persistence Types (EXT-05)
export interface StudentStudyPlanDTO {
  id: string;
  title?: string;
  examDate?: string;
  dailyHours?: number;
  subjects?: string;
  planJson: string;
  createdAt: string;
}

export interface SaveStudyPlanRequest {
  title?: string;
  examDate?: string;
  dailyHours?: number;
  subjects?: string;
  planJson: string;
}

export type { ChapterProgressionDTO, CourseProgressionDTO } from './auth';

