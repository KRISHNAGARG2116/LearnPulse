# Frontend Optimization Report — LearnPulse AI LMS

**Stack:** React 19, TypeScript 5.7, Vite 6.4.3, Tailwind CSS v4, React Router v7  
**Serving Tier:** Nginx 1.27 Alpine (`nginx.conf`, multi-stage `Dockerfile.frontend`)  

---

## 1. Executive Summary

The frontend was optimized in Week 14–15 using route-level `React.lazy()` code splitting, Rollup manual vendor chunking (`vendor-react`, `vendor-icons`, `vendor-charts`), Nginx Gzip compression, and immutable asset caching. Post-cleanup, a global non-blocking AI background task layer (`AiTaskContext` + `AiTaskIndicator`) and Study Planner UI/routing fixes were added and verified via TypeScript compilation and Vite production builds.

> [!NOTE]
> **Historical vs. Fresh Evidence:** The Week 14 before/after bundle comparison (`week14-evidence/frontend-build-before-after.txt`) and Week 15 Nginx routing/header checks (`week15-evidence/frontend-routing-verification.txt`) are historical. Post-cleanup, `tsc --noEmit` and `vite build` were freshly executed after the final Study Planner frontend fixes.

---

## 2. Bundle & Code-Splitting Optimization

### Historical Baseline vs. Optimized Build (`week14-evidence/frontend-build-before-after.txt`)
- **Before Optimization (Week 13 baseline):**
  - Single eager bundle: `index-4347Y3IJ.js` = **`800.61 kB`** (gzip: `230.75 kB`), triggering Vite's `> 500 kB` chunk-size warning.
- **After `React.lazy()` + Rollup `manualChunks` (Week 14):**
  - `vite.config.ts` splits `vendor-react` (`react`, `react-dom`, `react-router-dom`), `vendor-icons` (`lucide-react`), and `vendor-charts` (`chart.js`, `react-chartjs-2`), plus lazy-loaded route chunks for every Student, Teacher, and Admin page.
  - Main `index` chunk dropped to **`324.41 kB`** (gzip: `104.03 kB`) — a **59.5% reduction** — with zero Vite size warnings.

### Fresh Post-Fix Production Build (After Final Study Planner Edits)
- **`npm run lint` (`tsc --noEmit`):** **PASS** (`0` TypeScript errors across all 48 `.ts`/`.tsx` files).
- **`npm run build` (`tsc -b && vite build`):** **PASS** in **`3.60s`** (`1,706` modules transformed):
  - `dist/index.html`: `1.32 kB` (gzip: `0.64 kB`)
  - `dist/assets/index-BM_dZIc9.css`: `89.54 kB` (gzip: `12.59 kB`)
  - `dist/assets/index-BHCULS1Y.js`: `349.10 kB` (gzip: `108.91 kB`)
  - `dist/assets/vendor-react-DnOjhLim.js`: `52.21 kB` (gzip: `18.40 kB`)
  - `dist/assets/vendor-icons-BZ-C2sZx.js`: `33.23 kB` (gzip: `6.65 kB`)
  - `dist/assets/vendor-charts-CGAY0dRK.js`: `186.15 kB` (gzip: `65.06 kB`)
  - `dist/assets/StudentStudyPlannerPage-iz-ixmxv.js`: `15.05 kB` (gzip: `4.50 kB`)
  - All route chunks remain well under Vite's `500 kB` threshold.

---

## 3. Caching, Compression & Proxy Tuning (`nginx.conf`)

- **Gzip Compression:** Enabled (`gzip_comp_level 6`, `gzip_min_length 256`) for JS, CSS, JSON, SVG, and HTML.
- **Immutable Hashed Assets (`/assets/`):** `expires 1y`, `Cache-Control: public, no-transform, immutable`.
- **Fresh SPA Entrypoint (`/`):** `Cache-Control: no-store, no-cache, must-revalidate` so browsers always fetch the latest chunk manifest after deployments.
- **Long-Running AI Proxy (`/api/`):** `proxy_connect_timeout 60s`, `proxy_send_timeout 300s`, `proxy_read_timeout 300s` to prevent premature `504 Gateway Timeout` responses during CPU AI inference.

---

## 4. UX & Study Planner Frontend Fixes

- **Non-Blocking AI Task Architecture (`AiTaskContext.tsx`, `AiTaskIndicator.tsx`, `MainLayout.tsx`):**
  - Wraps the SPA in `<AiTaskProvider>` and renders a floating bottom-right `<AiTaskIndicator />` showing `running` (with live elapsed timer), `completed` (with direct **"Open Result Screen"** navigation), and `failed` states.
  - Integrated into `TeacherQuestionsPage.tsx` (`QUIZ`), `StudentMaterialViewerPage.tsx` (`SUMMARIZE`), and `StudentStudyPlannerPage.tsx` (`PLAN`).
- **Study Planner Frontend Opening & Selection Fixes (`StudentStudyPlannerPage.tsx`, `src/types/lms.ts`):**
  - Aligned TypeScript DTOs (`StudyPlanResponse`, `DailyScheduleItem`, `StudyPlanTask`) with the backend contract (`plan`, `daysRemaining`, `availableHoursPerDay`, `{ subject, topic, hours }`).
  - Corrected `startTask('PLAN', ...)` `targetUrl` from `/student/study-planner` (404) to `/student/study-plan` (matching `src/routes/index.tsx` and `MainLayout.tsx`).
  - Added `lastSyncedTaskIdRef` so completed background tasks do not overwrite user-selected saved plans, added `activeSavedPlanId` highlighting, smooth `roadmapRef` scroll-into-view, an explicit **"Open Plan"** button on archive cards, and local `YYYY-MM-DD` date comparison.

---

## 5. Outstanding Verification & Limitations
- **Lighthouse / Core Web Vitals Profiling:** **NOT VERIFIED** — no automated Lighthouse audit was run; optimization is evidenced by Vite bundle sizes and Nginx caching/compression headers.
- **In-Memory Background Task State:** `AiTaskContext` keeps running/completed task state in React memory (`useState`), so tasks persist across client-side route navigation but **do not** survive full page reloads (`F5`) or tab closure (though generated quizzes and study plans persist to PostgreSQL upon completion).
- **Latest Study Planner Browser Click-Through:** After deploying `StudentStudyPlannerPage-iz-ixmxv.js` to Nginx, `curl http://localhost:3000` confirmed the updated `index-BHCULS1Y.js` is served; interactive browser verification of clicking saved/generated plans in `http://localhost:3000/student/study-plan` requires manual confirmation in your active browser session.
