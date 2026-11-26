# LearnPulse AI LMS — Final Video Demonstration Guide (Week 16 Day 94)

This guide provides a comprehensive, timestamped recording runbook, exact navigation steps, voiceover talking points, copy-paste sample inputs, and presentation strategies for your final internship demonstration video.

---

## 1. Executive Demonstration Plan

- **Target Duration:** 10 – 12 minutes
- **Recording Resolution:** 1920x1080 (1080p) or 2560x1440 (1440p) at 60 fps
- **Browser Zoom:** 110% – 125% (ensures crisp, readable typography and clean chart rendering)
- **Target Audience:** Technical evaluators, academic mentors, and product stakeholders

### Recommended Flow & Timing

| Section | Role / Account | Route / Screen | Key Showcase Feature | Duration |
| :--- | :--- | :--- | :--- | :--- |
| **1. Introduction** | Title / Overview | Landing / Login | Architecture overview & core mission | 1:00 min |
| **2. Teacher Workflow** | `krishnagarg2116@gmail.com` | `/teacher/dashboard` | Subject CS101, Chapters, Materials, AI Quiz Gen | 2:30 min |
| **3. Student Progression** | `chrisgergoriginal@gmail.com` | `/student/subjects` & `/student/quiz/:id` | Document viewer, AI Summary, Chapter 1 & 2 unlocking | 2:30 min |
| **4. AI Learning Suite** | `chrisgergoriginal@gmail.com` | `/student/*` (AI tools) | AI Tutor, PDF Assistant (RAG), Code Explainer, Planner, Cards | 3:30 min |
| **5. Admin Governance** | `admin@learnpulse.ai` | `/admin/dashboard` | Analytics, AI telemetry, User & Faculty moderation | 1:30 min |
| **6. Conclusion** | Outro / Summary | Dashboard / Architecture | Security, test isolation, internship deliverables | 0:30 min |
| **Total** | | | | **~11:30 min** |

---

## 2. Pre-Recording Environment Checklist

Before hitting record, run through this 2-minute readiness check:

1. **Verify Docker Services are Healthy:**
   Ensure all 4 containers (`frontend`, `backend`, `db`, `ollama`) are running:
   ```bash
   docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
   ```
   *Frontend:* http://localhost:3000  
   *Backend:* http://localhost:8080/api/actuator/health  
   *Ollama:* http://localhost:11434  

2. **Warm Up the Local Ollama Model:**
   Local CPU LLM inference can experience cold-start latency on the first call (~20–30s). Send a quick query in advance so the model weights remain resident in memory during recording:
   ```bash
   curl -s -X POST http://localhost:11434/api/generate -d '{"model": "qwen2.5-coder:0.5b", "prompt": "hi", "stream": false}' > /dev/null
   ```

3. **Browser Setup:**
   - Use Google Chrome or Brave in a dedicated clean window.
   - Set zoom to **110%** or **125%** (`Cmd + +`).
   - Open three browser tabs or window profiles for seamless role switching:
     - **Tab 1:** Teacher session (`krishnagarg2116@gmail.com`)
     - **Tab 2:** Student session (`chrisgergoriginal@gmail.com`)
     - **Tab 3:** Admin session (`admin@learnpulse.ai`)
   *Alternatively, log out and log in cleanly on camera to demonstrate authentication.*

4. **Have the Copy-Paste Snippets Ready:**
   Keep Section 5 of this guide open on a secondary monitor or split screen to paste prompts and code snippets instantly without typing errors on camera.

---

## 3. Account Credentials Reference

| Role | Email | Password | Status | Initial State |
| :--- | :--- | :--- | :--- | :--- |
| **Teacher** | `krishnagarg2116@gmail.com` | `<your-teacher-password>` | Verified / Active | Assigned to `CS101`, 2 Chapters, 1 PDF uploaded |
| **Student** | `chrisgergoriginal@gmail.com` | `<your-student-password>` | Active | Enrolled in `CS101`, Chapter 1 Unlocked, Chapter 2 Locked |
| **Administrator** | `admin@learnpulse.ai` | Value from `.env` (`ADMIN_RECOVERY_PASSWORD`) | Active | Full platform governance & analytics |

---

## 4. Step-by-Step Recording Script & Walkthrough

---

### Part 1: Project Introduction & Architecture (0:00 – 1:00)

- **Screen to Show:** Browser at `http://localhost:3000/login`
- **Visual Action:** Show the clean LearnPulse AI login portal.
- **Narrative Talking Points:**
  - *"Welcome to the final showcase of LearnPulse AI LMS — an enterprise-grade, AI-native Learning Management System built from scratch across 16 weeks of intensive development."*
  - *"LearnPulse is engineered with a Spring Boot 3 enterprise backend, a responsive React 18 TypeScript frontend, a PostgreSQL 16 database with `pgvector` extension for semantic embeddings, and an on-premise Ollama instance running the Qwen 2.5 Coder model for 100% private, zero-data-leakage academic AI capabilities."*
  - *"Today, we will tour the complete end-to-end learning lifecycle: starting with faculty curriculum authoring, progressing through student mastery learning with automated chapter gating, exploring seven distinct AI academic features, and concluding with administrative governance and telemetry."*

---

### Part 2: Teacher Showcase — Curriculum Authoring & AI Quiz Generation (1:00 – 3:30)

- **Login Action:**
  - Email: `krishnagarg2116@gmail.com`
  - Password: `<your-password>`
  - Click **Sign In**.
- **Screen:** Teacher Dashboard (`/teacher/dashboard`)

#### 1. Inspect Assigned Subject & Hierarchy
- **Visual Action:**
  - Point out the active subject card: **CS101 — Java Programming & Object-Oriented Design**.
  - Click into the subject to reveal the two chapters:
    - **Chapter 1:** *Object-Oriented Fundamentals: Inheritance and Polymorphism*
    - **Chapter 2:** *Advanced Java: Interfaces, Exceptions, and Collections*
- **Talking Points:**
  - *"I am logged in as our verified faculty member. Teachers in LearnPulse operate within strict academic guardrails — faculty members can only manage content for subjects explicitly assigned to them by administration."*
  - *"Here we see our structured curriculum. Chapter 1 introduces core OOP concepts, and Chapter 2 covers advanced collections and exception handling."*

#### 2. Showcase Course Materials & Vector Indexing
- **Visual Action:**
  - Navigate to Chapter 1 materials.
  - Highlight the uploaded document: `Java_Programming_Fundamentals.pdf`.
- **Talking Points:**
  - *"Under Chapter 1, we have uploaded an academic textbook excerpt: `Java_Programming_Fundamentals.pdf`. When a document is uploaded, our backend automatically extracts text via Apache Tika, divides it into semantic chunks, and indexes it into PostgreSQL via pgvector using Spring AI embeddings for contextual retrieval."*

#### 3. Demonstrate AI Quiz Generation
- **Visual Action:**
  - Open the **AI Quiz Generator** modal or button.
  - Select document `Java_Programming_Fundamentals.pdf` (or enter topic *Polymorphism*).
  - Set Question Count: `3`, Difficulty: `Intermediate`.
  - Click **Generate Quiz with AI**.
  - While the LLM processes, explain what is happening under the hood (see Latency Strategy below).
  - Review the generated questions with their answer choices, correct answers, and pedagogical rationales.
  - Show the quiz saved in **DRAFT** status, ready for faculty review and publication.
- **Talking Points:**
  - *"Rather than manually authoring dozens of multiple-choice questions, faculty can leverage our on-premise AI Quiz Generator. The LLM reads the extracted textbook text, validates question structure, generates distractors and pedagogical rationales, and stores the quiz in DRAFT status for teacher review."*
  - *"Once reviewed, faculty publish the quiz to make it part of the chapter progression gate."*

---

### Part 3: Student Experience — Sequential Learning & Mastery Gating (3:30 – 6:00)

- **Login Action:**
  - Sign out of Teacher account, log in as Student:
  - Email: `chrisgergoriginal@gmail.com`
  - Password: `<your-password>`
  - Click **Sign In**.
- **Screen:** Student Dashboard (`/student/dashboard`) -> My Courses (`/student/subjects`)

#### 1. Show Enrolled Subject & Chapter Locking Gate
- **Visual Action:**
  - Click on **CS101 — Java Programming & Object-Oriented Design**.
  - Point to the chapter list:
    - **Chapter 1:** Shows **Unlocked** (green/active status, accessible).
    - **Chapter 2:** Shows **Locked** (padlock icon, disabled until Chapter 1 quiz is passed).
    - **Final Exam:** Shows **Locked** (requires all chapters to be completed).
- **Talking Points:**
  - *"Now logged in as student Chris Garg. LearnPulse enforces strict sequential mastery learning. Students cannot skip ahead or access advanced materials until they prove comprehension of prerequisite foundations."*
  - *"As we can see, Chapter 1 is unlocked, while Chapter 2 is locked. To unlock Chapter 2, the student must achieve at least 80% on the Chapter 1 assessment."*

#### 2. Open Chapter 1 & Generate AI Document Summary
- **Visual Action:**
  - Click into Chapter 1 (`/student/chapters/.../materials`).
  - View the document details.
  - Click the **AI Summary** button.
  - Display the generated structured summary with key takeaways and concepts.
- **Talking Points:**
  - *"Within the material viewer, students can invoke our on-demand Document Summarizer. It extracts key architectural concepts and takeaways from lengthy textbook readings, enabling high-efficiency revision."*

#### 3. Attempt & Pass Chapter 1 Assessment
- **Visual Action:**
  - Click **Take Chapter 1 Quiz** (`OOP Fundamentals Assessment`).
  - Answer the 3 questions:
    - Q1: *Which Java keyword is used by a subclass to inherit from a superclass?* -> Select **B: `extends`**
    - Q2: *What mechanism enables runtime polymorphism in Java?* -> Select **C: `Dynamic Method Dispatch (Method Overriding)`**
    - Q3: *Which OOP principle restricts direct access to an object's internal fields?* -> Select **A: `Encapsulation`**
  - Click **Submit Quiz**.
  - Show the immediate result screen: **Score: 100% (Passed)** with question-by-question breakdown.
  - Return to the Chapter list: **Chapter 2 is now UNLOCKED!**
- **Talking Points:**
  - *"Let's take the Chapter 1 assessment. LearnPulse evaluates the submission in real time against the backend answer key."*
  - *"With a 100% score, the backend mastery engine triggers an unlock event. Returning to our course outline, we see Chapter 2 has transitioned from locked to unlocked!"*

---

### Part 4: Interactive Student AI Suite (6:00 – 9:30)

Showcase the student-facing specialized AI tools from the left navigation bar.

#### Feature 1: AI Academic Tutor (`/student/tutor`)
- **Visual Action:**
  - Navigate to **AI Tutor** from sidebar.
  - Paste Prompt:
    ```
    Explain the difference between method overloading and method overriding in Java in two clear sentences.
    ```
  - Send message. Show the conversation history updating dynamically.
- **Talking Points:**
  - *"Our AI Tutor acts as a 24/7 personal academic mentor. It maintains multi-turn conversation history per student and is configured with pedagogical system prompts to guide learners conceptually rather than just spoon-feeding direct answers."*

#### Feature 2: PDF AI Assistant / Document RAG (`/student/pdf-assistant`)
- **Visual Action:**
  - Select the uploaded document `Java_Programming_Fundamentals.pdf`.
  - Paste Prompt:
    ```
    What is inheritance in Java and what keyword is used to implement it?
    ```
  - Click **Ask Document**.
  - Highlight the answer and point to the **Grounded Sources / Citations** showing exact chunk metadata and similarity confidence.
- **Talking Points:**
  - *"Our Document RAG Assistant leverages PostgreSQL pgvector for cosine similarity retrieval. The student asks a question, the backend queries the vector store for the most relevant document chunks, and prompts the LLM with strict grounding constraints. The UI explicitly displays the retrieved citation chunks so students can verify the source."*

#### Feature 3: Code Explainer (`/student/code-explainer`)
- **Visual Action:**
  - Navigate to **Code Explainer**.
  - Select Language: **Java**.
  - Paste Sample Code:
    ```java
    public class Fibonacci {
        public static int fib(int n) {
            if (n <= 1) return n;
            return fib(n - 1) + fib(n - 2);
        }
    }
    ```
  - Click **Explain Code**.
  - Highlight the structured response: Overview, Line-by-line Breakdown, Time Complexity ($O(2^n)$), Space Complexity ($O(n)$), and Optimization Tips (Dynamic Programming).
- **Talking Points:**
  - *"The Code Explainer provides static architectural and algorithmic analysis. It dissects logic, identifies asymptotic time and space complexity, and highlights potential stack overflow risks with recursive implementations."*

#### Feature 4: AI Study Planner (`/student/study-plan`)
- **Visual Action:**
  - Navigate to **Study Planner**.
  - Set Exam Target Date: (select a date ~7–14 days in the future).
  - Select Subjects: `Java Programming`, `Data Structures`.
  - Available Hours per Day: `3`.
  - Click **Generate Study Plan**.
  - Display the generated calendar with daily study blocks, milestones, and review sessions.
- **Talking Points:**
  - *"Our AI Study Planner creates realistic, balanced revision schedules bounded by student availability, preventing burnout and ensuring comprehensive topic coverage."*

#### Feature 5: AI Flashcards (`/student/flashcards`)
- **Visual Action:**
  - Navigate to **Flashcards**.
  - Paste Content:
    ```
    An interface in Java is an abstract type that specifies a contract of methods. A class implements an interface using the implements keyword. Multiple inheritance of type is supported through interfaces.
    ```
  - Set Card Count: `3`. Click **Generate Flashcards**.
  - Click on a flashcard to demonstrate the flip animation revealing the answer.
- **Talking Points:**
  - *"Finally, our AI Flashcard generator synthesizes active-recall flashcards with interactive flip interactions, ideal for spaced repetition study."*

---

### Part 5: Administrator Governance & Observability (9:30 – 11:00)

- **Login Action:**
  - Sign out of Student, log in as Administrator:
  - Email: `admin@learnpulse.ai`
  - Password: `[YOUR_ADMIN_PASSWORD]` (from `.env` `ADMIN_RECOVERY_PASSWORD`)
  - Click **Sign In**.
- **Screen:** Admin Dashboard (`/admin/dashboard`)

#### 1. System Analytics & Interactive Chart.js Visualizations
- **Visual Action:**
  - Showcase the high-level KPI cards: Total Students, Total Faculty, Active Courses, Quizzes Completed.
  - Highlight the interactive Chart.js graphs: Enrollment trends, Quiz pass/fail rates, and System activity.
- **Talking Points:**
  - *"The Admin Dashboard provides full institutional visibility. Administrators can monitor active enrollment trends, completion analytics, and curriculum performance across all departments."*

#### 2. User Management & Faculty Verification Guard
- **Visual Action:**
  - Navigate to **User Management** (`/admin/users`) and **Faculty Approvals** (`/admin/teachers`).
  - Show the verified status of teacher `krishnagarg2116@gmail.com`.
  - Point out role badges (STUDENT, TEACHER, ADMIN) and status badges (APPROVED, ACTIVE).
- **Talking Points:**
  - *"Security and access governance are built into the architecture. Public sign-up for teachers places accounts in a pending state until vetted by an administrator. Unapproved teachers cannot access curriculum authoring or AI quiz generation APIs."*

#### 3. Course & Quiz Content Moderation
- **Visual Action:**
  - Navigate to **Content Moderation** (`/admin/content-moderation`).
  - Show the published quizzes and uploaded course documents across all subjects.
- **Talking Points:**
  - *"Administrators have global oversight to moderate course content, review AI-generated quizzes, and ensure academic integrity across the platform."*

---

### Part 6: Technical Conclusion & Wrap-up (11:00 – 11:30)

- **Screen to Show:** System Overview or Architecture Diagram.
- **Talking Points:**
  - *"To summarize, LearnPulse AI LMS is a complete, enterprise-grade learning platform combining modern full-stack engineering with private, sovereign on-premise AI."*
  - *"Key technical achievements include:"*
    - *1. Strict database persistence with pgvector and automated integration test isolation.*
    - *2. Robust RBAC with JWT authentication and faculty verification guards.*
    - *3. Seven end-to-end AI capabilities powered by Spring AI and local Ollama.*
    - *4. Over 90% automated test coverage across 14 test suites.*
  - *"Thank you for watching the LearnPulse AI demonstration!"*

---

## 5. Copy-Paste Prompt & Input Library

Keep this section handy during recording to copy and paste inputs quickly:

### 1. AI Tutor Prompt
```text
Explain the difference between method overloading and method overriding in Java in two clear sentences.
```

### 2. PDF Assistant / RAG Question
```text
What is inheritance in Java and what keyword is used to implement it?
```

### 3. Code Explainer Snippet (Java)
```java
public class Fibonacci {
    public static int fib(int n) {
        if (n <= 1) return n;
        return fib(n - 1) + fib(n - 2);
    }
}
```

### 4. AI Flashcards Content Snippet
```text
An interface in Java is a contract containing method signatures. Classes use the implements keyword to adhere to an interface. Java supports multiple interface inheritance, allowing a class to implement multiple interfaces simultaneously.
```

### 5. Document Summarizer Content (if pasting manually)
```text
Object-oriented programming (OOP) is a programming paradigm based on the concept of objects, which can contain data in the form of fields and code in the form of methods. The four fundamental principles of OOP are encapsulation, abstraction, inheritance, and polymorphism. Encapsulation hides internal state and requires all interaction to be performed through an object's methods. Inheritance allows a subclass to inherit fields and methods from a superclass. Polymorphism allows subclasses to define their own unique behaviors while sharing the same parent interface. Dynamic method dispatch handles method execution at runtime.
```

---

## 6. How to Handle Local LLM Latency During Recording

Local LLM inference on CPU takes between 15 and 45 seconds per query. Here are professional techniques to keep your video engaging and seamless:

1. **The "Under the Hood" Narration (Recommended):**
   When you click *Generate*, do not sit in silence. Use the 20 seconds to explain the technical architecture:
   - *"While the model generates the response, notice that all inference is executing locally on our on-premise Ollama container. This guarantees complete student data privacy — sensitive student questions and textbook materials never leave our infrastructure to third-party cloud APIs."*
   - *"The backend uses Spring AI ChatClient with structured prompt templates, enforcing JSON formatting and system guardrails."*

2. **Pre-Generated Tab Staging (Pro Technique):**
   If you prefer a fast-paced video without any waiting:
   - Open a duplicate browser window or tab where you have already executed the AI feature once.
   - Click the button on camera, then transition: *"Here is the completed analysis generated by the model,"* switching to the ready tab.

3. **Post-Production Jump Cut:**
   If you plan to do quick video editing in DaVinci Resolve, Premiere, or QuickTime:
   - When the spinner starts, pause speaking for 2 seconds.
   - Once the response appears, pause for 1 second, then resume speaking.
   - During editing, simply cut the 20-second waiting period.

---

## 7. Troubleshooting & Recovery Runbook

| Symptom | Cause | Rapid Fix |
| :--- | :--- | :--- |
| **"Invalid Credentials" on Login** | Misspelled password or caps lock | Verify credentials against Section 3. Admin password is in `.env` (`ADMIN_RECOVERY_PASSWORD`). |
| **AI Request Returns 503 / Timeout** | Ollama container sleeping or busy | Check container: `docker logs --tail 20 lmsinternship-ollama`. Send warm-up request via curl. |
| **Quiz Progression Does Not Update** | Browser cached previous state | Perform a hard refresh: `Cmd + Shift + R` (Mac) or `Ctrl + Shift + R` (Windows). |
| **Backend API Connection Refused** | Backend container restarting | Run `docker ps` to verify all 4 containers are `Up (healthy)`. |
| **Font / Layout Too Small on Video** | High-DPI monitor scaling | Zoom browser to **125%** using `Cmd + +` so viewers on laptops and phones can read code clearly. |

---

*End of Demonstration Guide. You are fully prepared to record a professional, flawless demonstration of LearnPulse AI LMS!*
