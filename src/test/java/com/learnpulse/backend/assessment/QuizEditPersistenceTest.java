package com.learnpulse.backend.assessment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnpulse.backend.dto.UpdateQuestionRequest;
import com.learnpulse.backend.entity.*;
import com.learnpulse.backend.repository.*;
import com.learnpulse.backend.security.jwt.JwtProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.ai.chat.ChatClient;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class QuizEditPersistenceTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private QuizRepository quizRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private StudentQuizResultRepository resultRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private StudentEnrollmentRepository studentEnrollmentRepository;

    @Autowired
    private TeacherSubjectRepository teacherSubjectRepository;

    @Autowired
    private UploadedDocumentRepository documentRepository;

    @Autowired
    private NotesRepository notesRepository;

    @Autowired
    private JwtProvider jwtProvider;

    @MockBean
    private ChatClient chatClient;

    private User teacher1;
    private String teacher1Token;

    private User teacher2;
    private String teacher2Token;

    private User admin;
    private String adminToken;

    private User student;

    private Subject subject;
    private Chapter chapter;
    private Quiz quiz;
    private Question question1;
    private Question question2;

    @BeforeEach
    void setUp() {
        resultRepository.deleteAll();
        questionRepository.deleteAll();
        quizRepository.deleteAll();
        notesRepository.deleteAll();
        documentRepository.deleteAll();
        chapterRepository.deleteAll();
        studentEnrollmentRepository.deleteAll();
        teacherSubjectRepository.deleteAll();
        subjectRepository.deleteAll();
        userProfileRepository.deleteAll();
        userRepository.deleteAll();

        teacher1 = userRepository.save(User.builder()
                .email("teacher1@learnpulse.com")
                .password("$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF")
                .role(Role.TEACHER)
                .build());
        teacher1Token = jwtProvider.generateAccessToken(teacher1);

        teacher2 = userRepository.save(User.builder()
                .email("teacher2@learnpulse.com")
                .password("$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF")
                .role(Role.TEACHER)
                .build());
        teacher2Token = jwtProvider.generateAccessToken(teacher2);

        admin = userRepository.save(User.builder()
                .email("admin@learnpulse.com")
                .password("$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF")
                .role(Role.ADMIN)
                .build());
        adminToken = jwtProvider.generateAccessToken(admin);

        student = userRepository.save(User.builder()
                .email("student@learnpulse.com")
                .password("$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF")
                .role(Role.STUDENT)
                .build());

        subject = subjectRepository.save(Subject.builder()
                .name("Computer Networks")
                .code("CS-301")
                .build());

        chapter = chapterRepository.save(Chapter.builder()
                .subject(subject)
                .title("Transport Layer")
                .chapterNumber(1)
                .build());

        quiz = quizRepository.save(Quiz.builder()
                .subject(subject)
                .chapter(chapter)
                .title("TCP/UDP Protocol Suite Assessment")
                .totalMarks(5)
                .quizType(QuizType.CHAPTER_QUIZ)
                .status(QuizStatus.DRAFT)
                .isPublished(false)
                .passingScorePercentage(60.0)
                .createdBy(teacher1)
                .build());

        question1 = questionRepository.save(Question.builder()
                .quiz(quiz)
                .questionText("Which protocol provides reliable, connection-oriented data transfer?")
                .optionA("UDP")
                .optionB("TCP")
                .optionC("ICMP")
                .optionD("ARP")
                .correctAnswer("B")
                .explanation("TCP ensures byte-stream reliability via 3-way handshakes and ACKs.")
                .marks(2)
                .source(QuestionSource.AI_GENERATED)
                .build());

        question2 = questionRepository.save(Question.builder()
                .quiz(quiz)
                .questionText("What is the default port for DNS queries?")
                .optionA("22")
                .optionB("53")
                .optionC("80")
                .optionD("443")
                .correctAnswer("B")
                .explanation("DNS uses UDP/TCP port 53.")
                .marks(3)
                .source(QuestionSource.AI_GENERATED)
                .build());

        quiz.setTotalMarks(5);
        quizRepository.save(quiz);
    }

    @Test
    @DisplayName("GAP-03: Teacher can successfully update question text, options, and persistence survives reload")
    void teacherCanUpdateQuestionPersisted() throws Exception {
        UpdateQuestionRequest request = UpdateQuestionRequest.builder()
                .questionText("Updated: Which transport layer protocol is connection-oriented and provides reliable stream delivery?")
                .optionA("User Datagram Protocol (UDP)")
                .optionB("Transmission Control Protocol (TCP)")
                .optionC("Internet Control Message Protocol (ICMP)")
                .optionD("Address Resolution Protocol (ARP)")
                .correctAnswer("B")
                .explanation("TCP provides in-order, guaranteed delivery through sequence numbers.")
                .marks(3)
                .build();

        mockMvc.perform(put("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(question1.getId().toString()))
                .andExpect(jsonPath("$.data.questionText").value(request.getQuestionText()))
                .andExpect(jsonPath("$.data.optionA").value("User Datagram Protocol (UDP)"))
                .andExpect(jsonPath("$.data.optionB").value("Transmission Control Protocol (TCP)"))
                .andExpect(jsonPath("$.data.marks").value(3));

        // Verify direct database persistence
        Question reloaded = questionRepository.findById(question1.getId()).orElseThrow();
        assertEquals(request.getQuestionText(), reloaded.getQuestionText());
        assertEquals("User Datagram Protocol (UDP)", reloaded.getOptionA());
        assertEquals("Transmission Control Protocol (TCP)", reloaded.getOptionB());
        assertEquals("B", reloaded.getCorrectAnswer());
        assertEquals(3, reloaded.getMarks());

        // Verify quiz total marks updated from 2+3 to 3+3 = 6
        Quiz reloadedQuiz = quizRepository.findById(quiz.getId()).orElseThrow();
        assertEquals(6, reloadedQuiz.getTotalMarks());
    }

    @Test
    @DisplayName("GAP-03: Reject question update if options are duplicate")
    void rejectQuestionUpdateWithDuplicateOptions() throws Exception {
        UpdateQuestionRequest request = UpdateQuestionRequest.builder()
                .questionText("Question with non-distinct choices")
                .optionA("TCP")
                .optionB("TCP")
                .optionC("UDP")
                .optionD("ICMP")
                .correctAnswer("A")
                .marks(1)
                .build();

        mockMvc.perform(put("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("distinct")));
    }

    @Test
    @DisplayName("GAP-03: Unauthorized teacher cannot modify another teacher's quiz question")
    void rejectUnauthorizedTeacherModification() throws Exception {
        UpdateQuestionRequest request = UpdateQuestionRequest.builder()
                .questionText("Malicious update from unauthorized teacher")
                .optionA("A")
                .optionB("B")
                .optionC("C")
                .optionD("D")
                .correctAnswer("A")
                .marks(1)
                .build();

        mockMvc.perform(put("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("GAP-03: Block modifying published quiz question if student attempts already exist")
    void rejectModificationIfStudentAttemptsExist() throws Exception {
        // Mark quiz published
        quiz.setIsPublished(true);
        quiz.setStatus(QuizStatus.PUBLISHED);
        quizRepository.save(quiz);

        // Record a student attempt
        resultRepository.save(StudentQuizResult.builder()
                .quiz(quiz)
                .student(student)
                .score(5)
                .totalMarks(5)
                .percentage(100.0)
                .correctAnswers(2)
                .wrongAnswers(0)
                .isPassed(true)
                .build());

        UpdateQuestionRequest request = UpdateQuestionRequest.builder()
                .questionText("Attempting to edit active evaluated question")
                .optionA("A")
                .optionB("B")
                .optionC("C")
                .optionD("D")
                .correctAnswer("A")
                .marks(1)
                .build();

        mockMvc.perform(put("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("student attempt records")));
    }

    @Test
    @DisplayName("GAP-03: Teacher can delete question and totalMarks is recalculated")
    void teacherCanDeleteQuestion() throws Exception {
        mockMvc.perform(delete("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher1Token))
                .andExpect(status().isOk());

        assertFalse(questionRepository.existsById(question1.getId()));

        Quiz reloaded = quizRepository.findById(quiz.getId()).orElseThrow();
        assertEquals(3, reloaded.getTotalMarks()); // 5 - 2 = 3
    }

    @Test
    @DisplayName("GAP-03: Reject question deletion if only one question remains in quiz")
    void rejectDeletionWhenOnlyOneQuestionRemains() throws Exception {
        questionRepository.delete(question2);

        mockMvc.perform(delete("/api/teacher/quizzes/{quizId}/questions/{questionId}", quiz.getId(), question1.getId())
                        .header("Authorization", "Bearer " + teacher1Token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("at least one question")));
    }
}
