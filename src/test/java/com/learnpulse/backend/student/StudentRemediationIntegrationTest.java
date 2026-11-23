package com.learnpulse.backend.student;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnpulse.backend.dto.CreateFlashcardRequest;
import com.learnpulse.backend.dto.SaveCodeExplanationRequest;
import com.learnpulse.backend.dto.SaveStudyPlanRequest;
import com.learnpulse.backend.dto.UpdateUserProfileRequest;
import com.learnpulse.backend.dto.RevealAnswerRequest;
import com.learnpulse.backend.entity.*;
import com.learnpulse.backend.repository.*;
import com.learnpulse.backend.security.jwt.JwtProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class StudentRemediationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private QuizRepository quizRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private StudentEnrollmentRepository studentEnrollmentRepository;

    @Autowired
    private StudentFlashcardRepository flashcardRepository;

    @Autowired
    private CodeExplanationRecordRepository explanationRepository;

    @Autowired
    private StudentStudyPlanRepository studyPlanRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtProvider jwtProvider;

    private User student;
    private User admin;
    private String studentToken;
    private String adminToken;
    private Subject testSubject;
    private Chapter testChapter;
    private Quiz testQuiz;
    private Question testQuestion;

    @BeforeEach
    void setUp() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 8);

        student = userRepository.findByEmail("student.rem@" + uniqueSuffix + ".com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .email("student.rem@" + uniqueSuffix + ".com")
                        .password(passwordEncoder.encode("Password123!"))
                        .role(Role.STUDENT)
                        .enabled(true)
                        .build()));

        admin = userRepository.findByEmail("admin.rem@" + uniqueSuffix + ".com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .email("admin.rem@" + uniqueSuffix + ".com")
                        .password(passwordEncoder.encode("Password123!"))
                        .role(Role.ADMIN)
                        .enabled(true)
                        .build()));

        studentToken = jwtProvider.generateAccessToken(student);
        adminToken = jwtProvider.generateAccessToken(admin);

        testSubject = subjectRepository.save(Subject.builder()
                .name("Distributed Systems " + uniqueSuffix)
                .code("DS-" + uniqueSuffix)
                .description("Advanced Distributed Architecture")
                .build());

        testChapter = chapterRepository.save(Chapter.builder()
                .subject(testSubject)
                .title("Consensus Protocols")
                .chapterNumber(1)
                .description("Raft and Paxos")
                .build());

        testQuiz = quizRepository.save(Quiz.builder()
                .subject(testSubject)
                .chapter(testChapter)
                .title("Consensus Mastery Quiz")
                .quizType(QuizType.CHAPTER_QUIZ)
                .status(QuizStatus.PUBLISHED)
                .totalMarks(10)
                .createdBy(admin)
                .isPublished(true)
                .build());

        testQuestion = questionRepository.save(Question.builder()
                .quiz(testQuiz)
                .questionText("Which protocol uses terms and leader heartbeats?")
                .optionA("Paxos")
                .optionB("Raft")
                .optionC("Two-Phase Commit")
                .optionD("Gossip")
                .correctAnswer("B")
                .explanation("Raft divides time into terms and elects a leader via heartbeats.")
                .marks(1)
                .build());
    }

    @Test
    @DisplayName("GAP-15: Student can self-enroll in an academic subject")
    void testStudentSelfEnrollment() throws Exception {
        mockMvc.perform(post("/api/student/enrollment/subjects/" + testSubject.getId())
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.subjectId").value(testSubject.getId().toString()))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // Idempotency check: enrolling again returns 409 Conflict
        mockMvc.perform(post("/api/student/enrollment/subjects/" + testSubject.getId())
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value("error"));
    }

    @Test
    @DisplayName("GAP-10: Single-question answer reveal practice mode endpoint")
    void testRevealAnswerPracticeMode() throws Exception {
        RevealAnswerRequest request = RevealAnswerRequest.builder()
                .selectedOption("B")
                .build();

        mockMvc.perform(post("/api/quizzes/" + testQuiz.getId() + "/questions/" + testQuestion.getId() + "/reveal")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.isCorrect").value(true))
                .andExpect(jsonPath("$.data.correctAnswer").value("B"))
                .andExpect(jsonPath("$.data.explanation").value(containsString("Raft divides time into terms")));
    }

    @Test
    @DisplayName("EXT-03: Student flashcards persistence across sessions")
    void testStudentFlashcardsPersistence() throws Exception {
        CreateFlashcardRequest cardRequest = CreateFlashcardRequest.builder()
                .deckTitle("Distributed Systems Deck")
                .question("What is the CAP Theorem?")
                .answer("Consistency, Availability, Partition Tolerance - choose two.")
                .build();

        String response = mockMvc.perform(post("/api/student/flashcards")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cardRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.deckTitle").value("Distributed Systems Deck"))
                .andReturn().getResponse().getContentAsString();

        String cardId = objectMapper.readTree(response).path("data").path("id").asText();

        // Retrieve saved flashcards
        mockMvc.perform(get("/api/student/flashcards")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].question").value("What is the CAP Theorem?"));

        // Delete flashcard
        mockMvc.perform(delete("/api/student/flashcards/" + cardId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("EXT-04: Student code explainer history persistence")
    void testCodeExplanationPersistence() throws Exception {
        SaveCodeExplanationRequest explRequest = SaveCodeExplanationRequest.builder()
                .language("java")
                .codeSnippet("public boolean isEven(int n) { return n % 2 == 0; }")
                .summary("Checks whether integer is divisible by 2.")
                .timeComplexity("O(1)")
                .spaceComplexity("O(1)")
                .explanationJson("{\"complexity\":\"O(1)\"}")
                .build();

        mockMvc.perform(post("/api/student/code-explanations")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(explRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.language").value("java"))
                .andExpect(jsonPath("$.data.timeComplexity").value("O(1)"));

        // Retrieve explanation history
        mockMvc.perform(get("/api/student/code-explanations")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].summary").value("Checks whether integer is divisible by 2."));
    }

    @Test
    @DisplayName("EXT-05: Student study planner persistence in PostgreSQL")
    void testStudyPlanPersistence() throws Exception {
        SaveStudyPlanRequest planRequest = SaveStudyPlanRequest.builder()
                .title("Final Exam Revision Plan")
                .examDate("2026-12-15")
                .dailyHours(4)
                .subjects("Distributed Systems, Operating Systems")
                .planJson("{\"days\":[{\"day\":1,\"task\":\"Read Chapter 1\"}]}")
                .build();

        String response = mockMvc.perform(post("/api/student/study-plans")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(planRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.title").value("Final Exam Revision Plan"))
                .andReturn().getResponse().getContentAsString();

        String planId = objectMapper.readTree(response).path("data").path("id").asText();

        // Retrieve saved study plans
        mockMvc.perform(get("/api/student/study-plans")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].examDate").value("2026-12-15"));

        // Delete study plan
        mockMvc.perform(delete("/api/student/study-plans/" + planId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("GAP-11: Admin user profile editing endpoint (PATCH /api/admin/users/{id})")
    void testAdminUserProfileEditing() throws Exception {
        UpdateUserProfileRequest updateRequest = UpdateUserProfileRequest.builder()
                .firstName("UpdatedFirst")
                .lastName("UpdatedLast")
                .department("Computer Science & Engineering")
                .enrollmentNumber("STU-2026-999")
                .build();

        mockMvc.perform(patch("/api/admin/users/" + student.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.data.firstName").value("UpdatedFirst"))
                .andExpect(jsonPath("$.data.lastName").value("UpdatedLast"))
                .andExpect(jsonPath("$.data.department").value("Computer Science & Engineering"))
                .andExpect(jsonPath("$.data.enrollmentNumber").value("STU-2026-999"));
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
        flashcardRepository.deleteAll();
        explanationRepository.deleteAll();
        studyPlanRepository.deleteAll();
        studentEnrollmentRepository.deleteAll();
        if (testQuestion != null && questionRepository.existsById(testQuestion.getId())) {
            questionRepository.deleteById(testQuestion.getId());
        }
        if (testQuiz != null && quizRepository.existsById(testQuiz.getId())) {
            quizRepository.deleteById(testQuiz.getId());
        }
        if (testChapter != null && chapterRepository.existsById(testChapter.getId())) {
            chapterRepository.deleteById(testChapter.getId());
        }
        if (testSubject != null && subjectRepository.existsById(testSubject.getId())) {
            subjectRepository.deleteById(testSubject.getId());
        }
        if (student != null) {
            userProfileRepository.findByUserId(student.getId()).ifPresent(userProfileRepository::delete);
            userRepository.findById(student.getId()).ifPresent(userRepository::delete);
        }
        if (admin != null) {
            userProfileRepository.findByUserId(admin.getId()).ifPresent(userProfileRepository::delete);
            userRepository.findById(admin.getId()).ifPresent(userRepository::delete);
        }
    }
}
