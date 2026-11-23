package com.learnpulse.backend.document;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnpulse.backend.entity.*;
import com.learnpulse.backend.repository.*;
import com.learnpulse.backend.security.jwt.JwtProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class LectureNotesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private ChapterRepository chapterRepository;

    @Autowired
    private NotesRepository notesRepository;

    @Autowired
    private UploadedDocumentRepository documentRepository;

    @Autowired
    private StudentEnrollmentRepository studentEnrollmentRepository;

    @Autowired
    private TeacherSubjectRepository teacherSubjectRepository;

    @Autowired
    private StudentQuizResultRepository resultRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private QuizRepository quizRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private ObjectMapper objectMapper;

    private User verifiedTeacher;
    private User unverifiedTeacher;
    private User enrolledStudent;
    private User unenrolledStudent;

    private String verifiedTeacherToken;
    private String unverifiedTeacherToken;
    private String enrolledStudentToken;
    private String unenrolledStudentToken;

    private Subject subject;
    private Chapter chapter;

    @BeforeEach
    void setUp() {
        resultRepository.deleteAll();
        questionRepository.deleteAll();
        quizRepository.deleteAll();
        notesRepository.deleteAll();
        documentRepository.deleteAll();
        studentEnrollmentRepository.deleteAll();
        teacherSubjectRepository.deleteAll();
        chapterRepository.deleteAll();
        subjectRepository.deleteAll();
        userProfileRepository.deleteAll();
        userRepository.deleteAll();

        // 1. Verified Teacher
        verifiedTeacher = userRepository.save(User.builder()
                .email("verified_prof@learnpulse.ai")
                .password(passwordEncoder.encode("Pass123!"))
                .role(Role.TEACHER)
                .build());
        userProfileRepository.save(UserProfile.builder()
                .user(verifiedTeacher)
                .firstName("Verified")
                .lastName("Teacher")
                .teacherVerificationStatus(TeacherVerificationStatus.APPROVED)
                .build());
        verifiedTeacherToken = jwtProvider.generateAccessToken(verifiedTeacher);

        // 2. Unverified Teacher
        unverifiedTeacher = userRepository.save(User.builder()
                .email("unverified_prof@learnpulse.ai")
                .password(passwordEncoder.encode("Pass123!"))
                .role(Role.TEACHER)
                .build());
        userProfileRepository.save(UserProfile.builder()
                .user(unverifiedTeacher)
                .firstName("Unverified")
                .lastName("Teacher")
                .teacherVerificationStatus(TeacherVerificationStatus.PENDING)
                .build());
        unverifiedTeacherToken = jwtProvider.generateAccessToken(unverifiedTeacher);

        // 3. Enrolled Student
        enrolledStudent = userRepository.save(User.builder()
                .email("enrolled_student@learnpulse.ai")
                .password(passwordEncoder.encode("Pass123!"))
                .role(Role.STUDENT)
                .build());
        userProfileRepository.save(UserProfile.builder()
                .user(enrolledStudent)
                .firstName("Enrolled")
                .lastName("Student")
                .build());
        enrolledStudentToken = jwtProvider.generateAccessToken(enrolledStudent);

        // 4. Unenrolled Student
        unenrolledStudent = userRepository.save(User.builder()
                .email("unenrolled_student@learnpulse.ai")
                .password(passwordEncoder.encode("Pass123!"))
                .role(Role.STUDENT)
                .build());
        userProfileRepository.save(UserProfile.builder()
                .user(unenrolledStudent)
                .firstName("Unenrolled")
                .lastName("Student")
                .build());
        unenrolledStudentToken = jwtProvider.generateAccessToken(unenrolledStudent);

        // Academic Subject & Chapter
        subject = subjectRepository.save(Subject.builder()
                .name("Operating Systems")
                .code("OS401")
                .description("Processes, memory management, and threads")
                .build());

        chapter = chapterRepository.save(Chapter.builder()
                .title("Process Scheduling")
                .chapterNumber(1)
                .subject(subject)
                .build());

        // Enroll only student 1
        studentEnrollmentRepository.save(StudentEnrollment.builder()
                .student(enrolledStudent)
                .subject(subject)
                .status(EnrollmentStatus.ACTIVE)
                .build());
    }

    @Test
    @DisplayName("Verified teacher can successfully upload lecture note with content")
    void testUploadLectureNoteSuccess() throws Exception {
        mockMvc.perform(multipart("/api/teacher/upload-note")
                        .param("title", "CPU Scheduling Algorithms Overview")
                        .param("content", "Covers FCFS, SJF, Round Robin, and Priority Scheduling.")
                        .param("subjectId", subject.getId().toString())
                        .param("chapterId", chapter.getId().toString())
                        .header("Authorization", "Bearer " + verifiedTeacherToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("success")))
                .andExpect(jsonPath("$.data.title", is("CPU Scheduling Algorithms Overview")))
                .andExpect(jsonPath("$.data.subjectName", is("Operating Systems")))
                .andExpect(jsonPath("$.data.chapterTitle", is("Process Scheduling")));
    }

    @Test
    @DisplayName("Unverified teacher uploading lecture note is rejected with 403 Forbidden")
    void testUnverifiedTeacherUploadRejected() throws Exception {
        mockMvc.perform(multipart("/api/teacher/upload-note")
                        .param("title", "Unauthorized Note")
                        .param("content", "Should fail due to teacher verification guard.")
                        .param("subjectId", subject.getId().toString())
                        .header("Authorization", "Bearer " + unverifiedTeacherToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Student role cannot upload lecture note (403 Forbidden)")
    void testStudentUploadRejected() throws Exception {
        mockMvc.perform(multipart("/api/teacher/upload-note")
                        .param("title", "Student Note")
                        .param("content", "Students are not allowed to author lecture notes.")
                        .header("Authorization", "Bearer " + enrolledStudentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Teacher can list all notes they authored via GET /api/teacher/notes")
    void testGetTeacherNotes() throws Exception {
        // Create 2 notes
        notesRepository.save(Notes.builder()
                .title("Note 1")
                .content("Content 1")
                .teacher(verifiedTeacher)
                .subject(subject)
                .chapter(chapter)
                .build());

        notesRepository.save(Notes.builder()
                .title("Note 2")
                .content("Content 2")
                .teacher(verifiedTeacher)
                .subject(subject)
                .build());

        mockMvc.perform(get("/api/teacher/notes")
                        .header("Authorization", "Bearer " + verifiedTeacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("success")))
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].teacherEmail", is("verified_prof@learnpulse.ai")));
    }

    @Test
    @DisplayName("Enrolled student can retrieve chapter notes via GET /api/notes")
    void testEnrolledStudentCanRetrieveNotes() throws Exception {
        notesRepository.save(Notes.builder()
                .title("Process Synchronization")
                .content("Semaphores and Mutex Locks")
                .teacher(verifiedTeacher)
                .subject(subject)
                .chapter(chapter)
                .build());

        mockMvc.perform(get("/api/notes")
                        .param("subjectId", subject.getId().toString())
                        .param("chapterId", chapter.getId().toString())
                        .header("Authorization", "Bearer " + enrolledStudentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("success")))
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title", is("Process Synchronization")));
    }

    @Test
    @DisplayName("Unenrolled student accessing subject notes is rejected with 403 Forbidden")
    void testUnenrolledStudentNotesRejected() throws Exception {
        notesRepository.save(Notes.builder()
                .title("Secret Operating Systems Notes")
                .content("Protected materials")
                .teacher(verifiedTeacher)
                .subject(subject)
                .chapter(chapter)
                .build());

        mockMvc.perform(get("/api/notes")
                        .param("subjectId", subject.getId().toString())
                        .header("Authorization", "Bearer " + unenrolledStudentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Retrieve single note by ID via GET /api/notes/{id}")
    void testGetNoteByIdSuccess() throws Exception {
        Notes note = notesRepository.save(Notes.builder()
                .title("Deadlock Avoidance")
                .content("Banker's Algorithm")
                .teacher(verifiedTeacher)
                .subject(subject)
                .chapter(chapter)
                .build());

        mockMvc.perform(get("/api/notes/" + note.getId())
                        .header("Authorization", "Bearer " + enrolledStudentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("success")))
                .andExpect(jsonPath("$.data.title", is("Deadlock Avoidance")))
                .andExpect(jsonPath("$.data.content", is("Banker's Algorithm")));
    }
}
