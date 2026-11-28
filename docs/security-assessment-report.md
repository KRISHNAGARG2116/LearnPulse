# Security Assessment Report — LearnPulse AI LMS

**Project:** LearnPulse AI LMS  
**Assessment Period:** Week 14–16 (with Post-Cleanup Re-Verification)  
**Target Environment:** Spring Boot 3.2.5 (Java 21) + React 19 SPA + Nginx 1.27 + PostgreSQL 16  

---

## 1. Executive Summary

LearnPulse AI LMS enforces stateless JWT authentication, strict role-based access control (RBAC) across `ADMIN`, `TEACHER`, and `STUDENT` roles, production secret-strength validation, HTTP security headers, and prompt-injection boundaries for AI features. All core authentication and authorization boundaries were verified both historically (Week 14–15) and freshly post-cleanup.

> [!NOTE]
> **Historical vs. Fresh Evidence:** Week 14 unit tests (`JwtProviderTest`, `44/44` unit tests) and Week 15 RBAC/full-suite runs (`240/241` passing) reflect the pre-cleanup test suite. Post-cleanup, `TestDatabaseSafetyGuardTest` (`2/2`), live role authentication (`ADMIN`, `TEACHER`, `STUDENT`), and live RBAC boundary checks (`401` unauthenticated, `403` cross-role) were freshly verified against the running Docker stack.

---

## 2. Authentication & Secret Management Controls

| Control | Implementation | Verification Status | Evidence Source |
|---|---|---|---|
| **Stateless JWT Auth** | `JwtProvider` + `JwtAuthenticationFilter` (`SessionCreationPolicy.STATELESS`) | **PASS** (Historical + Fresh) | `week14-evidence/backend-unit-tests.txt` (`JwtProviderTest`: 9/9); Fresh login checks (`ADMIN`, `TEACHER`, `STUDENT`) |
| **Production JWT Key Enforcement** | `JwtProvider` rejects null, empty, invalid Base64, `< 256-bit` keys, and default dev secret when `SPRING_PROFILES_ACTIVE=prod` | **PASS** (Historical) | `week14-evidence/backend-unit-tests.txt` (`testValidateSecretDefaultInProduction`, `testValidateSecretStrongInProduction`) |
| **Password Hashing** | Spring Security `BCryptPasswordEncoder` | **PASS** (Fresh) | Live `POST /api/auth/login` verified for all 3 active accounts |
| **Public Admin Registration Block** | Public `/api/auth/register` blocks `ADMIN` creation; `AdminAccountInitializer` initializes baseline admin only if `adminCount == 0` | **PASS** (Fresh) | Inspected `AdminAccountInitializer.java`; startup logs confirm existing admin preserved |
| **Secrets Hygiene** | `.env` excluded via `.gitignore` and `.dockerignore`; `.env.example` contains placeholders only; hardcoded test DB password removed from `pom.xml` and `src/test/resources/application.yml` | **PASS** (Fresh) | `git check-ignore -v .env`; post-cleanup `grep` scan across `src/`, `docs/`, `README.md` |

---

## 3. Role-Based Access Control (RBAC) & API Security

`SecurityConfig.java` enforces endpoint-level and method-level (`@PreAuthorize`) restrictions:
- `/api/auth/**`, `/api/v1/status/**`, `/v3/api-docs/**`, `/swagger-ui/**` → Public
- `/api/admin/**` → `ROLE_ADMIN`
- `/api/teacher/**`, `/api/ai/generate-quiz` → `ROLE_TEACHER` or `ROLE_ADMIN`
- `/api/student/**` → `ROLE_STUDENT`

### Verified Authorization Results
- **Fresh Post-Cleanup Verification:**
  - Unauthenticated `GET /api/admin/users` → **401 Unauthorized** (`PASS`)
  - `STUDENT` token on `GET /api/admin/users` → **403 Forbidden** (`PASS`)
  - `TEACHER` token on `GET /api/admin/users` → **403 Forbidden** (`PASS`)
  - `ADMIN` token on `/api/admin/users`, `/api/admin/analytics/summary`, `/api/subjects` → **200 OK** (`PASS`)
  - `TEACHER` token on `/api/teacher/enrollment/subjects`, `/api/teacher/enrollment/students` → **200 OK** (`PASS`)
  - `STUDENT` token on `/api/student/enrollment/subjects`, `/api/student/profile`, `/api/student/progress` → **200 OK** (`PASS`)
- **Historical Week 15 Verification (`week15-evidence/role-workflows-test.txt`):**
  - Confirmed `STUDENT` blocked (`403`) on teacher/admin endpoints and `TEACHER` blocked (`403`) on admin endpoints via legacy `/api/*/test` controllers (subsequently removed during cleanup as dev-only endpoints).

---

## 4. Infrastructure, Header & AI Security

- **HTTP Security Headers (`week15-evidence/backend-health-verification.txt` & `frontend-routing-verification.txt`):**
  - Nginx (`nginx.conf`) sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, and `server_tokens off`.
  - Spring Security sets `Cache-Control: no-cache, no-store, max-age=0, must-revalidate` on API responses.
- **Container Non-Root Execution (`Dockerfile`):**
  - Backend container runs under non-root user `appuser:appgroup` (`eclipse-temurin:21-jre-alpine`).
- **AI Prompt Injection & Input Bounds (`week14-evidence/backend-unit-tests.txt`):**
  - Code Explainer wraps untrusted source code in `[SOURCE CODE BOUNDARY START]` / `[SOURCE CODE BOUNDARY END]` (`CodeExplanationTest.testPromptInjectionInCodeHandledSafely`: historical `PASS`).
  - Input length limits enforced via `AiLimitsConstants` (`MAX_SUMMARIZE_CHARS=20000`, `MAX_CODE_EXPLAIN_CHARS=10000`, `MAX_FLASHCARDS_CHARS=15000`, `MAX_STUDY_PLAN_SUBJECTS=10`, `MAX_QUIZ_GEN_CHARS=20000`).
- **Production Database Test Isolation:**
  - `TestDatabaseSafetyGuard` and `TestDatabaseSafetyExecutionListener` abort test execution with `IllegalStateException` if a test targets `learning_assistant_db` (`TestDatabaseSafetyGuardTest`: `2/2` **PASS** freshly).

---

## 5. Outstanding Findings, Limitations & Recommendations

| Severity | Finding / Limitation | Status | Recommendation |
|---|---|---|---|
| **Medium** | **Admin Concurrency Edge Case (Historical):** In `week15-evidence/full-test-suite-results.txt`, `AdminConcurrencyTest.testConcurrentDemotionPreventsZeroAdmins` failed (`1/241` failure: second concurrent demotion did not return `409 Conflict`). | Historical **FAIL** (not re-run post-cleanup) | Add optimistic locking (`@Version`) or pessimistic row lock on admin demotion/deletion in `AdminUserService` if concurrent multi-admin updates are expected. |
| **Low** | **HTTP Without TLS in Local Docker:** Local deployment serves HTTP on ports `3000` and `8080`. | Expected for local/demo | Terminate TLS (HTTPS) via reverse proxy / load balancer before public internet exposure. |
| **Low** | **External Vulnerability Scan Not Performed:** No automated OWASP ZAP / Trivy / dependency CVE scan was executed. | **NOT VERIFIED** | Run `trivy image` and `npm audit` prior to public production release. |
