# System Resilience Assessment Report — LearnPulse AI LMS

**Architecture:** 4-Container Docker Compose Stack (`frontend`, `backend`, `db`, `ollama`)  
**Network:** Dedicated bridge network (`learnpulse-network`)  

---

## 1. Executive Summary

LearnPulse AI LMS demonstrates strong resilience across container restarts, persistent storage volumes, AI malformed-JSON recovery, and deterministic business-rule guards. During Week 16 stabilization, critical AI resilience gaps (quiz JSON array parsing, code-explainer regex corruption, and Study Planner 300s runaway loops / hour-allocation drift) were resolved and verified.

> [!NOTE]
> **Historical vs. Fresh Evidence:** Container restart persistence (`week15-evidence/persistence-restart-tests.txt`) and LLM offline `503` unit tests (`week14-evidence/backend-unit-tests.txt`) are historical. Post-cleanup, container health, multi-restart data preservation, Study Planner deterministic recovery, and self-contained multi-stage Docker builds were freshly verified.

---

## 2. Infrastructure & Container Resilience

| Mechanism | Configuration | Verification | Source |
|---|---|---|---|
| **Restart Policies** | `restart: unless-stopped` on all 4 services (`db`, `ollama`, `backend`, `frontend`) | **PASS** (Historical + Fresh) | `docker-compose.yml` |
| **Startup Dependency Ordering** | `backend` waits on `db` (`service_healthy`) and `ollama` (`service_healthy`); `frontend` waits on `backend` (`service_healthy`) | **PASS** (Fresh) | `docker-compose.yml`, `docker ps` |
| **Health Checks** | `pg_isready` (db), `ollama list` (ollama), `curl /api/v1/status` (backend), `wget /health` (frontend) | **PASS** (Fresh) | All 4 containers `Up (healthy)` |
| **Persistent Named Volumes** | `postgres_data`, `ollama_data`, `backend_uploads` survive container restarts and image rebuilds | **PASS** (Historical + Fresh) | `week15-evidence/persistence-restart-tests.txt`; fresh `docker compose up -d --no-deps backend` preserved all DB data & uploads |
| **Resource Caps** | `db`: `1.5` CPU / `1024M`; `ollama`: `4.0` CPU / `4096M`; `backend`: `2.0` CPU / `1536M`; `frontend`: `0.5` CPU / `256M` | **PASS** (Configured) | `docker-compose.yml` |

---

## 3. AI Inference & Parsing Resilience

Because local CPU inference runs on a quantized 0.5B model (`qwen2.5-coder:0.5b`), several resilience layers protect the application from malformed or slow LLM responses:

1. **LLM Unavailability Handling (`503 Service Unavailable`):**
   - Verified historically (`week14-evidence/backend-unit-tests.txt`: `CodeExplanationTest`, `StudyPlanTest`, `FlashcardGenerationTest`, `DocumentSummarizationTest`, `DocumentEmbeddingTest`) that Ollama timeouts/connection failures map cleanly to HTTP `503` without crashing the JVM.
2. **Nginx & Backend Timeout Alignment:**
   - `OLLAMA_READ_TIMEOUT_MS=360000` (backend) and `proxy_read_timeout 300s` (Nginx) prevent premature gateway timeouts on multi-step CPU inference.
3. **Structured JSON Parsing & Repair (`StructuredAiOutputParser.java`, `FlexibleQuizResponseDeserializer.java`):**
   - Strips markdown code fences and prose wrappers, maps alternative quiz JSON shapes (`[...]` arrays, `options` arrays, full-text answers), and repairs unclosed array strings and truncated trailing keys.
   - Fixed a regex defect (`repairJson` line 189/217) that previously stripped valid JSON array brackets on Code Explainer outputs.
4. **Deterministic Study Planner Resilience (`StudyPlanService.java`, `PromptManager.java`):**
   - **Token Bounding:** `OllamaOptions.withNumPredict(600)` (multi-day) and `withNumPredict(140)` (single-day) eliminated the `5m32s` runaway generation loop.
   - **Day-Count Recovery:** `ensureRequestedPlanningDays(...)` fills any omitted dates via bounded per-day LLM calls (`maxDayAttempts = 3`).
   - **Deterministic Hour Allocation:** Java assigns `0.1h` increments in `allocateDailyHoursDeterministically(...)` after validating non-blank subjects/topics, eliminating LLM arithmetic drift while keeping `validateStudyPlanHours(...)` enforced.
5. **Non-Blocking Frontend UX (`AiTaskContext.tsx`, `AiTaskIndicator.tsx`):**
   - Prevents route navigation from cancelling in-flight Quiz, Summarization, or Study Planner requests.

---

## 4. Resilience Gaps & Operational Precautions

- **CPU Inference Concurrency:** Ollama runs on CPU (`4.0` CPUs max). Concurrent AI requests from multiple users queue inside Ollama and multiply latency; for live demonstrations, trigger AI operations sequentially.
- **No Circuit Breaker / Async Queue Broker:** AI calls execute over synchronous HTTP requests (kept non-blocking on the client via `AiTaskContext` in-memory state); a browser refresh (`F5`) mid-request loses UI tracking even though backend persistence completes for Quiz Generation.
- **Database Concurrency Edge Case:** Historical `AdminConcurrencyTest` failure (`1/241`) indicates concurrent admin demotions need row-level/optimistic locking before high-concurrency multi-admin deployment.
- **Load / Chaos Stress Testing:** **NOT VERIFIED** — resilience under sustained high-RPS load or simulated disk-full conditions was not tested.
