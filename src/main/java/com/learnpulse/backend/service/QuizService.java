package com.learnpulse.backend.service;

import com.learnpulse.backend.dto.*;
import com.learnpulse.backend.entity.*;
import com.learnpulse.backend.exception.ApiException;
import com.learnpulse.backend.exception.ResourceNotFoundException;
import com.learnpulse.backend.repository.ChapterRepository;
import com.learnpulse.backend.repository.QuestionRepository;
import com.learnpulse.backend.repository.QuizRepository;
import com.learnpulse.backend.repository.StudentQuizResultRepository;
import com.learnpulse.backend.repository.SubjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final SubjectRepository subjectRepository;
    private final ChapterRepository chapterRepository;
    private final StudentQuizResultRepository studentQuizResultRepository;
    private final CourseProgressionService courseProgressionService;
    private final EnrollmentService enrollmentService;

    @Transactional
    public TeacherQuizDTO createQuiz(User creator, CreateQuizRequest request) {
        if (creator == null) {
            throw new ApiException("Authentication required to create quiz", HttpStatus.UNAUTHORIZED);
        }

        if (request.getQuestions() == null || request.getQuestions().isEmpty()) {
            throw new ApiException("Quiz must contain at least one question", HttpStatus.BAD_REQUEST);
        }

        Subject subject = null;
        if (request.getSubjectId() != null) {
            subject = subjectRepository.findById(request.getSubjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Subject not found with ID: " + request.getSubjectId()));
        }

        Chapter chapter = null;
        if (request.getChapterId() != null) {
            chapter = chapterRepository.findById(request.getChapterId())
                    .orElseThrow(() -> new ResourceNotFoundException("Chapter not found with ID: " + request.getChapterId()));
            if (subject != null && !chapter.getSubject().getId().equals(subject.getId())) {
                throw new ApiException("Chapter does not belong to the specified subject", HttpStatus.BAD_REQUEST);
            }
        }

        QuizType quizType = request.getQuizType() != null ? request.getQuizType() : (chapter != null ? QuizType.CHAPTER_QUIZ : QuizType.FINAL_COURSE_QUIZ);
        QuizStatus status = request.getStatus() != null ? request.getStatus() : QuizStatus.PUBLISHED;
        boolean isPublished = request.getIsPublished() != null ? request.getIsPublished() : true;
        double passingScore = request.getPassingScorePercentage() != null ? request.getPassingScorePercentage() : (quizType == QuizType.FINAL_COURSE_QUIZ ? 75.0 : 80.0);

        int calculatedTotalMarks = 0;
        List<Question> questionEntities = new ArrayList<>();

        Quiz quiz = Quiz.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .subject(subject)
                .chapter(chapter)
                .quizType(quizType)
                .status(status)
                .isPublished(isPublished)
                .passingScorePercentage(passingScore)
                .teacherPriorities(request.getTeacherPriorities())
                .customInstructions(request.getCustomInstructions())
                .createdBy(creator)
                .totalMarks(0)
                .build();

        for (CreateQuestionRequest qReq : request.getQuestions()) {
            int qMarks = (qReq.getMarks() != null && qReq.getMarks() > 0) ? qReq.getMarks() : 1;
            calculatedTotalMarks += qMarks;

            QuestionSource source = qReq.getSource() != null ? qReq.getSource() : QuestionSource.TEACHER_MANUAL;

            Question question = Question.builder()
                    .quiz(quiz)
                    .questionText(qReq.getQuestionText().trim())
                    .optionA(qReq.getOptionA().trim())
                    .optionB(qReq.getOptionB().trim())
                    .optionC(qReq.getOptionC().trim())
                    .optionD(qReq.getOptionD().trim())
                    .correctAnswer(qReq.getCorrectAnswer().trim().toUpperCase())
                    .source(source)
                    .marks(qMarks)
                    .build();

            questionEntities.add(question);
        }

        quiz.setTotalMarks(calculatedTotalMarks);
        quiz.setQuestions(questionEntities);

        Quiz savedQuiz = quizRepository.save(quiz);
        log.info("Quiz created successfully with ID: {} and total marks: {}", savedQuiz.getId(), savedQuiz.getTotalMarks());

        return mapToTeacherDTO(savedQuiz);
    }

    @Transactional
    public TeacherQuizDTO publishQuiz(User teacher, UUID quizId) {
        if (teacher == null) {
            throw new ApiException("Authentication required to publish quiz", HttpStatus.UNAUTHORIZED);
        }

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));

        if (teacher.getRole() != Role.ADMIN && (quiz.getCreatedBy() == null || !quiz.getCreatedBy().getId().equals(teacher.getId()))) {
            throw new ApiException("Access Denied: You do not have permission to publish this quiz", HttpStatus.FORBIDDEN);
        }

        List<Question> questions = questionRepository.findByQuizId(quizId);
        if (questions == null || questions.isEmpty()) {
            throw new ApiException("Cannot publish quiz without questions. At least one valid question is required.", HttpStatus.BAD_REQUEST);
        }

        quiz.setStatus(QuizStatus.PUBLISHED);
        quiz.setIsPublished(true);

        Quiz savedQuiz = quizRepository.save(quiz);
        log.info("Quiz published successfully with ID: {}", savedQuiz.getId());
        return mapToTeacherDTO(savedQuiz);
    }

    @Transactional
    public TeacherQuestionDTO updateQuestion(User requester, UUID quizId, UUID questionId, UpdateQuestionRequest request) {
        if (requester == null) {
            throw new ApiException("Authentication required to update question", HttpStatus.UNAUTHORIZED);
        }

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));

        if (requester.getRole() != Role.ADMIN && (quiz.getCreatedBy() == null || !quiz.getCreatedBy().getId().equals(requester.getId()))) {
            throw new ApiException("Access Denied: You do not have permission to edit this quiz", HttpStatus.FORBIDDEN);
        }

        if (quiz.getStatus() == QuizStatus.PUBLISHED && !studentQuizResultRepository.findByQuizId(quizId).isEmpty()) {
            throw new ApiException("Cannot modify questions for a published quiz that already has student attempt records", HttpStatus.BAD_REQUEST);
        }

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with ID: " + questionId));

        if (!question.getQuiz().getId().equals(quizId)) {
            throw new ApiException("Question ID " + questionId + " does not belong to Quiz ID " + quizId, HttpStatus.BAD_REQUEST);
        }

        String optA = request.getOptionA().trim();
        String optB = request.getOptionB().trim();
        String optC = request.getOptionC().trim();
        String optD = request.getOptionD().trim();

        Set<String> distinct = new HashSet<>(Arrays.asList(optA.toLowerCase(), optB.toLowerCase(), optC.toLowerCase(), optD.toLowerCase()));
        if (distinct.size() < 4) {
            throw new ApiException("All four options must be distinct", HttpStatus.BAD_REQUEST);
        }

        String answer = request.getCorrectAnswer().trim().toUpperCase();
        if (!Arrays.asList("A", "B", "C", "D").contains(answer)) {
            throw new ApiException("Correct answer must be one of 'A', 'B', 'C', or 'D'", HttpStatus.BAD_REQUEST);
        }

        question.setQuestionText(request.getQuestionText().trim());
        question.setOptionA(optA);
        question.setOptionB(optB);
        question.setOptionC(optC);
        question.setOptionD(optD);
        question.setCorrectAnswer(answer);
        question.setExplanation(request.getExplanation() != null ? request.getExplanation().trim() : null);
        if (request.getMarks() != null && request.getMarks() > 0) {
            question.setMarks(request.getMarks());
        }

        Question savedQuestion = questionRepository.save(question);

        List<Question> allQuestions = questionRepository.findByQuizId(quizId);
        int totalMarks = allQuestions.stream().mapToInt(Question::getMarks).sum();
        quiz.setTotalMarks(totalMarks);
        quizRepository.save(quiz);

        log.info("Question ID {} updated successfully for Quiz ID {} by user {}", questionId, quizId, requester.getEmail());

        return TeacherQuestionDTO.builder()
                .id(savedQuestion.getId())
                .questionText(savedQuestion.getQuestionText())
                .optionA(savedQuestion.getOptionA())
                .optionB(savedQuestion.getOptionB())
                .optionC(savedQuestion.getOptionC())
                .optionD(savedQuestion.getOptionD())
                .correctAnswer(savedQuestion.getCorrectAnswer())
                .explanation(savedQuestion.getExplanation())
                .marks(savedQuestion.getMarks())
                .source(savedQuestion.getSource() != null ? savedQuestion.getSource().name() : null)
                .build();
    }

    @Transactional
    public void deleteQuestion(User requester, UUID quizId, UUID questionId) {
        if (requester == null) {
            throw new ApiException("Authentication required to delete question", HttpStatus.UNAUTHORIZED);
        }

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));

        if (requester.getRole() != Role.ADMIN && (quiz.getCreatedBy() == null || !quiz.getCreatedBy().getId().equals(requester.getId()))) {
            throw new ApiException("Access Denied: You do not have permission to edit this quiz", HttpStatus.FORBIDDEN);
        }

        if (quiz.getStatus() == QuizStatus.PUBLISHED && !studentQuizResultRepository.findByQuizId(quizId).isEmpty()) {
            throw new ApiException("Cannot delete questions for a published quiz that already has student attempt records", HttpStatus.BAD_REQUEST);
        }

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with ID: " + questionId));

        if (!question.getQuiz().getId().equals(quizId)) {
            throw new ApiException("Question ID " + questionId + " does not belong to Quiz ID " + quizId, HttpStatus.BAD_REQUEST);
        }

        List<Question> questions = questionRepository.findByQuizId(quizId);
        if (questions.size() <= 1) {
            throw new ApiException("Cannot delete the only question in the quiz. A quiz must contain at least one question.", HttpStatus.BAD_REQUEST);
        }

        questionRepository.delete(question);

        int remainingMarks = questions.stream()
                .filter(q -> !q.getId().equals(questionId))
                .mapToInt(Question::getMarks)
                .sum();
        quiz.setTotalMarks(remainingMarks);
        quizRepository.save(quiz);

        log.info("Question ID {} deleted from Quiz ID {} by user {}", questionId, quizId, requester.getEmail());
    }

    @Transactional(readOnly = true)
    public RevealAnswerResponseDTO revealAnswerForQuestion(User student, UUID quizId, UUID questionId, RevealAnswerRequest request) {
        if (student == null) {
            throw new ApiException("Authentication required to reveal answer", HttpStatus.UNAUTHORIZED);
        }

        if (request == null || request.getSelectedOption() == null || request.getSelectedOption().trim().isEmpty()) {
            throw new ApiException("An option must be selected before revealing the correct answer", HttpStatus.BAD_REQUEST);
        }

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with ID: " + questionId));

        if (!question.getQuiz().getId().equals(quiz.getId())) {
            throw new ApiException("Question ID " + questionId + " does not belong to Quiz ID " + quizId, HttpStatus.BAD_REQUEST);
        }

        String selected = request.getSelectedOption().trim().toUpperCase();
        if (!selected.matches("^[A-D]$")) {
            throw new ApiException("Invalid option selected. Must be 'A', 'B', 'C', or 'D'", HttpStatus.BAD_REQUEST);
        }

        boolean isCorrect = question.getCorrectAnswer().equalsIgnoreCase(selected);

        String explanation = (question.getExplanation() != null && !question.getExplanation().trim().isEmpty())
                ? question.getExplanation()
                : "The correct answer is Option " + question.getCorrectAnswer() + ".";

        return RevealAnswerResponseDTO.builder()
                .questionId(question.getId())
                .selectedOption(selected)
                .isCorrect(isCorrect)
                .correctAnswer(question.getCorrectAnswer())
                .explanation(explanation)
                .build();
    }

    @Transactional(readOnly = true)
    public List<StudentQuizDTO> getQuizzesForStudent(User requester, UUID subjectId, UUID chapterId) {
        if (requester != null && requester.getRole() == Role.STUDENT) {
            if (subjectId != null && !enrollmentService.isStudentActivelyEnrolled(requester.getId(), subjectId)) {
                throw new ApiException("Access Denied: Student is not actively enrolled in this subject", HttpStatus.FORBIDDEN);
            }
            if (chapterId != null) {
                Chapter ch = chapterRepository.findById(chapterId)
                        .orElseThrow(() -> new ResourceNotFoundException("Chapter not found with ID: " + chapterId));
                if (!enrollmentService.isStudentActivelyEnrolled(requester.getId(), ch.getSubject().getId())) {
                    throw new ApiException("Access Denied: Student is not actively enrolled in this chapter's subject", HttpStatus.FORBIDDEN);
                }
            }
        }

        List<Quiz> quizzes;
        if (subjectId != null && chapterId != null) {
            quizzes = quizRepository.findBySubjectIdAndChapterId(subjectId, chapterId);
        } else if (subjectId != null) {
            quizzes = quizRepository.findBySubjectId(subjectId);
        } else if (chapterId != null) {
            quizzes = quizRepository.findByChapterId(chapterId);
        } else {
            quizzes = quizRepository.findAll();
        }

        return quizzes.stream()
                .filter(q -> Boolean.TRUE.equals(q.getIsPublished()) && q.getStatus() == QuizStatus.PUBLISHED)
                .map(this::mapToStudentDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StudentQuizDTO> getQuizzesForStudent(UUID subjectId, UUID chapterId) {
        return getQuizzesForStudent(null, subjectId, chapterId);
    }

    @Transactional(readOnly = true)
    public StudentQuizDTO getQuizByIdForStudent(User student, UUID quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));

        if (student != null) {
            courseProgressionService.validateQuizAccess(student, quiz);
        }

        return mapToStudentDTO(quiz);
    }

    @Transactional(readOnly = true)
    public TeacherQuizDTO getQuizByIdForTeacher(UUID quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with ID: " + quizId));
        return mapToTeacherDTO(quiz);
    }

    public StudentQuizDTO mapToStudentDTO(Quiz quiz) {
        List<StudentQuestionDTO> studentQuestions = quiz.getQuestions().stream()
                .map(q -> StudentQuestionDTO.builder()
                        .id(q.getId())
                        .questionText(q.getQuestionText())
                        .optionA(q.getOptionA())
                        .optionB(q.getOptionB())
                        .optionC(q.getOptionC())
                        .optionD(q.getOptionD())
                        .marks(q.getMarks())
                        .build())
                .collect(Collectors.toList());

        return StudentQuizDTO.builder()
                .id(quiz.getId())
                .title(quiz.getTitle())
                .description(quiz.getDescription())
                .subjectId(quiz.getSubject() != null ? quiz.getSubject().getId() : null)
                .subjectName(quiz.getSubject() != null ? quiz.getSubject().getName() : null)
                .chapterId(quiz.getChapter() != null ? quiz.getChapter().getId() : null)
                .chapterTitle(quiz.getChapter() != null ? quiz.getChapter().getTitle() : null)
                .totalMarks(quiz.getTotalMarks())
                .quizType(quiz.getQuizType())
                .status(quiz.getStatus())
                .isPublished(quiz.getIsPublished())
                .passingScorePercentage(quiz.getPassingScorePercentage())
                .createdById(quiz.getCreatedBy().getId())
                .createdByEmail(quiz.getCreatedBy().getEmail())
                .questions(studentQuestions)
                .createdAt(quiz.getCreatedAt())
                .build();
    }

    public TeacherQuizDTO mapToTeacherDTO(Quiz quiz) {
        List<TeacherQuestionDTO> teacherQuestions = quiz.getQuestions().stream()
                .map(q -> TeacherQuestionDTO.builder()
                        .id(q.getId())
                        .questionText(q.getQuestionText())
                        .optionA(q.getOptionA())
                        .optionB(q.getOptionB())
                        .optionC(q.getOptionC())
                        .optionD(q.getOptionD())
                        .correctAnswer(q.getCorrectAnswer())
                        .marks(q.getMarks())
                        .explanation(q.getExplanation())
                        .source(q.getSource() != null ? q.getSource().name() : null)
                        .build())
                .collect(Collectors.toList());

        return TeacherQuizDTO.builder()
                .id(quiz.getId())
                .title(quiz.getTitle())
                .description(quiz.getDescription())
                .subjectId(quiz.getSubject() != null ? quiz.getSubject().getId() : null)
                .subjectName(quiz.getSubject() != null ? quiz.getSubject().getName() : null)
                .chapterId(quiz.getChapter() != null ? quiz.getChapter().getId() : null)
                .chapterTitle(quiz.getChapter() != null ? quiz.getChapter().getTitle() : null)
                .totalMarks(quiz.getTotalMarks())
                .quizType(quiz.getQuizType())
                .status(quiz.getStatus())
                .isPublished(quiz.getIsPublished())
                .passingScorePercentage(quiz.getPassingScorePercentage())
                .teacherPriorities(quiz.getTeacherPriorities())
                .customInstructions(quiz.getCustomInstructions())
                .createdById(quiz.getCreatedBy().getId())
                .createdByEmail(quiz.getCreatedBy().getEmail())
                .questions(teacherQuestions)
                .createdAt(quiz.getCreatedAt())
                .build();
    }
}
