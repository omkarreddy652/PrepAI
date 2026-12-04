# PrepAI — Technical Audit Before Semester 8 Capstone Development

**Audit date:** 2026-12-04
**Commit audited:** `f2250f8` (branch `main`, clean working tree)
**Scope:** whole repository (backend, frontend, SQL scripts, tests, build and configuration) plus a read-only look at the local MySQL schema
**Type:** audit only. No application source, dependency or database changes were made.

### How to read this report

| Tag | Meaning |
|---|---|
| **[VERIFIED]** | Confirmed by reading the code, by running something, or by a read-only database query. Evidence is cited. |
| **[INFERRED]** | Follows from the code but was not exercised at runtime. |
| **[RECOMMENDATION]** | A proposal. Nothing has been implemented. |

Secrets were never printed. Database checks used only `information_schema` and aggregate `COUNT`s. No personal data was read.

---

## 1. Executive Summary

PrepAI is a **well-engineered layered Spring Boot monolith with a React SPA**. The core student modules are real, not mock-ups:

- resume upload
- coding practice through Judge0
- timed aptitude tests
- Gemini-based text mock interviews
- the analytics dashboard

Every one of them goes from the React page through a REST controller and service to MySQL. Each enforces per-user ownership and validates input. The code shows careful engineering in places:

- transactions kept short around external calls
- pessimistic and optimistic locking
- staged file deletion
- PDF signature checks
- answer keys hidden from students

**The audit also found significant gaps between what the project is described as doing and what the code does:**

| # | Headline finding | Evidence |
|---|---|---|
| 1 | **"AI resume analysis" is not AI.** It is a keyword and section-heading heuristic over 6 hard-coded roles. The code describes its own result as *"not an official ATS score, an AI evaluation…"*. | [AtsScoringService.java:237](../src/main/java/interview_platform/service/AtsScoringService.java#L237) |
| 2 | **Voice interview: not implemented.** There is no speech, audio or microphone code anywhere. | repo-wide search |
| 3 | **Admin panel: not implemented.** There are no admin endpoints and no admin UI. No admin user exists (all 19 users are `student`). Question and test management services exist but no controller calls them. | `SecurityConfig`, DB counts, §11 |
| 4 | **Email notifications: not implemented.** There is no mail dependency, configuration or code. | [pom.xml](../pom.xml) |
| 5 | **Recommendations are rule-based**: 6 if/else rules inside the analytics service. The DB table `recommendations` has no entity and 0 rows. | [AnalyticsService.java:803](../src/main/java/interview_platform/service/AnalyticsService.java#L803) |
| 6 | **The integration tests run against the live development database** with `ddl-auto=update`. The seed tests connect as root and create and drop schemas. 5 of the 19 users in the dev DB look like test leftovers. | §10 |
| 7 | **There is no schema versioning.** The schema is managed by Hibernate `ddl-auto=update` plus manual SQL scripts. The live DB has orphan tables and shadow legacy columns. | §6 |
| 8 | **Git history contains secrets.** Commit `62c949e` (pushed to GitHub) has a hard-coded JWT signing key and a literal DB password. Current config is clean. | §9 |
| 9 | **Only one AI integration exists** (`GeminiInterviewService`). It is interview-specific and records no token usage. It has no structured-output schema and student answers are open to prompt injection. | §8 |
| 10 | **The role model is a single string, and only `STUDENT` is functional.** There is no RBAC for recruiters or placement officers and no institution or tenant concept. | `User.role`, `SecurityConfig` |

**Tests (actually run in this audit):**

- Backend pure-unit suites: **30/30 passed**.
- Frontend `node:test` suites: **66/66 passed**.
- ESLint: **clean**.
- The 9 Spring Boot integration and seed test classes (52 tests) were **deliberately not run**, because they write to the developer database. Reports from an earlier run (2026-12-03 22:40) in `target/` show them passing. That result was not reproduced in this audit.

**Bottom line:** the codebase can be extended into the capstone **without changing the stack or splitting into services**. Two things should come first:

- a short **Phase 0 foundation** (RBAC, Flyway baseline, isolated test DB, a shared AI client, a skills taxonomy, per-question aptitude storage, and the defect fixes)
- then **Explainable Placement Readiness Scoring** as the first capstone feature (§15–16)

---

## 2. Repository Structure

```
interview-platform/
├── pom.xml                       Spring Boot 4.1.1 parent, Java 21, jjwt 0.12.6, PDFBox 3.0.6, MySQL
├── .env.example                  Template for DB/JWT/Gemini/Judge0/CORS settings (.env is git-ignored)
├── src/main/java/interview_platform/
│   ├── InterviewPlatformApplication.java
│   ├── config/        (4)  SecurityConfig, JwtAuthenticationFilter, PasswordConfig, GlobalExceptionHandler
│   ├── controller/   (11)  Auth, User, StudentProfile, Resume, ResumeAnalysis, CodingQuestion,
│   │                       CodingSubmission, AptitudeTest, MockInterview, Analytics, Test
│   ├── service/      (18)  User, CustomUserDetails, Jwt, StudentProfile, Resume, PdfTextExtractor,
│   │                       ResumeAnalysis, AtsScoring, CodingQuestion, CodingTestCase, CodingSubmission,
│   │                       Judge0, AptitudeTest, AptitudeQuestion, AptitudeTestResult,
│   │                       InterviewSession, GeminiInterview, Analytics
│   ├── repository/   (13)  one Spring Data JPA repository per entity
│   ├── entity/       (13)  User, StudentProfile, Resume, ResumeAnalysis, CodingQuestion, CodingTestCase,
│   │                       CodingSubmission, AptitudeTest, AptitudeQuestion, AptitudeAttempt,
│   │                       AptitudeTestResult, InterviewSession, InterviewResponse
│   ├── dto/          (28)  request/response DTOs + AnalyticsProjections (interface projections)
│   └── exception/     (5)  GeminiException, Judge0Exception, ResourceConflict/Forbidden/Gone
├── src/main/resources/
│   ├── application.properties    all secrets via ${ENV_VAR}; ddl-auto=update
│   └── db/                       aptitude_attempt_migration.sql (idempotent), 2 seed scripts, 1 data-fix script
├── src/test/java/interview_platform/   14 test classes (5 unit, 7 @SpringBootTest, 2 seed-script)
├── frontend/                     React 19 + Vite 8, axios, react-router 7, recharts, lucide-react
│   └── src/
│       ├── *.jsx (8 pages)       Login, Dashboard, ResumeATS, CodingPractice, AptitudeTests,
│       │                         MockInterview, Performance, Settings
│       ├── api/      (7 + 4 tests)  axios client + per-module API wrappers
│       ├── components/           ProtectedRoute, layout/AppLayout, aptitude/*, interview/*
│       ├── context/              AuthContext, ThemeContext
│       └── utils/   (9 + 9 tests)  pure logic (normalisers, view-model builders)
├── uploads/resumes/              local PDF storage (git-ignored)
├── backups/                      3 local SQL dumps (git-ignored; contain real user data)
└── .github/modernize/            Java-upgrade tool hook scripts (no CI workflow exists)
```

**Architecture style [VERIFIED]:** a classic *layered* monolith (controller → service → repository) split into packages by technical layer, not by feature. ~150 Java files and ~17.5k lines of frontend code.

**Missing infrastructure [VERIFIED]:**

- no CI workflow
- no Dockerfile or compose file
- no Flyway or Liquibase
- no Spring profiles
- no `src/test/resources`
- no OpenAPI or Swagger
- no Actuator

---

## 3. Existing Feature Implementation Matrix

Legend: FE = frontend, BE = backend API, Svc = service logic, DB = persistence, Val = validation, AuthZ = ownership/authorisation, Err = error handling, Tests = automated tests exist.

| # | Feature | Classification | FE | BE | Svc | DB | Val | AuthZ | Err | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | User authentication | **Fully implemented** (minor defects) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ |
| 2 | User profile | **Fully implemented (basic schema)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | ⚠️ FE only |
| 3 | Resume upload | **Fully implemented and verified** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 4 | AI resume analysis | **Not implemented as AI.** A heuristic stand-in is present. | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | ✅ | ⚠️ | ✅ |
| 5 | ATS scoring | **Implemented (keyword heuristic, limited)** | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | ✅ | ⚠️ | ✅ |
| 6 | Coding practice (Judge0) | **Fully implemented and verified** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 7 | Aptitude tests | **Fully implemented** (no per-answer persistence, no content API) | ✅ | ✅ | ✅ | ⚠️ | ✅ | ✅ | ✅ | ✅ |
| 8 | AI text mock interviews | **Fully implemented and verified** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 9 | Voice interview | **Not implemented** | ❌ | ❌ | ❌ | ❌ | – | – | – | ❌ |
| 10 | Performance dashboard | **Fully implemented** | ✅ | ✅ | ✅ | read-only | ✅ | ✅ | ✅ | ✅ |
| 11 | Personalised recommendations | **Partially implemented** (rule-based, not persisted) | ✅ | ✅ (inside `/analytics/overview`) | ⚠️ | ❌ | – | ✅ | ✅ | ✅ |
| 12 | Admin panel | **Not implemented** (dead service methods = backend-only fragments) | ❌ | ❌ | ⚠️ | ⚠️ orphan table | – | ❌ | – | ❌ |
| 13 | Email notifications | **Not implemented** | ❌ | ❌ | ❌ | ❌ | – | – | – | ❌ |

### Evidence per feature

**1. Authentication [VERIFIED]**

How it works:
- Login: `POST /api/auth/login` in [AuthController.login](../src/main/java/interview_platform/controller/AuthController.java). BCrypt (`PasswordConfig`), then the JWT is signed HS256 with a configurable secret that must be ≥32 bytes ([JwtService](../src/main/java/interview_platform/service/JwtService.java)).
- Registration: `POST /api/users/register` always sets role `student`.
- Change password: `PUT /api/auth/change-password` requires the current password.
- The filter re-reads the user's role from the DB on every request ([JwtAuthenticationFilter](../src/main/java/interview_platform/config/JwtAuthenticationFilter.java)), so role changes take effect immediately.

Defects:
- **D1. Error-detail leak.** [UserController.java:39-42](../src/main/java/interview_platform/controller/UserController.java#L39-L42) catches *any* `RuntimeException` during registration and returns `e.getMessage()` with HTTP 409. `RegisterRequest` has no `@Size` on `name` (DB column is 100) or `email` (150). Too-long input therefore raises a `DataIntegrityViolationException`, whose message normally contains the SQL statement, and that message is sent back to the client. [INFERRED from code; not executed]
- **D2. `users.created_at` is never set.** `User` has no `@PrePersist` and Hibernate inserts an explicit `NULL`, overriding the DB default. Live DB: **18 of 19 users have `created_at IS NULL`**. [VERIFIED by aggregate query]
- No rate limiting or lockout on login.
- Registration reveals whether an email already exists ("Email already registered").
- `GET /api/users/count` is public.
- No token revocation. Tokens stay valid for 24 h after a password change.

**2. Profile [VERIFIED]**

How it works:
- `GET/POST/PUT /api/profile` in [StudentProfileController](../src/main/java/interview_platform/controller/StudentProfileController.java), always scoped to the authenticated user.
- Bean validation on phone, year and lengths ([StudentProfileRequest](../src/main/java/interview_platform/dto/StudentProfileRequest.java)).
- The UI is in `Settings.jsx`, via `profileApi.js`.

Limitations:
- `skills` is a free-text `TEXT` column. All 4 live rows hold comma-separated text.
- No projects, experience, certifications, target roles, CGPA or links. The career engine and recruiter search will need these.
- Concurrent `POST` requests can collide on `uk_student_profiles_user_id`. The resulting `DataIntegrityViolationException` falls through to a generic 500.
- No backend profile test.

**3. Resume upload [VERIFIED]**

How it works:
- `POST /api/resumes/upload`, plus `GET /api/resumes`, `GET /{id}/text`, `GET /{id}/download` and `DELETE /{id}` ([ResumeController](../src/main/java/interview_platform/controller/ResumeController.java)).
- [ResumeService.uploadAndSavePdfResume](../src/main/java/interview_platform/service/ResumeService.java) applies these checks:
  - 10 MB limit
  - `.pdf` extension
  - `%PDF-` signature
  - PDFBox parse
  - rejects encrypted PDFs
  - UUID file name
  - path-traversal and symlink guards
  - deletes the file if the DB write fails
- Delete uses a stage → DB transaction → cleanup sequence.
- All lookups go through `findByResumeIdAndUserUserId`, so access is scoped to the owner.

Residual risk: a decompression-bomb or very complex PDF can use a lot of heap (PDFBox runs on the request thread with no page limit).

**4–5. Resume analysis and ATS [VERIFIED]**

How it works:
- `POST /api/resume-analysis/{resumeId}/analyze`, `GET /{resumeId}`, `GET /{resumeId}/history`.
- [AtsScoringService](../src/main/java/interview_platform/service/AtsScoringService.java):
  - **6 roles × 7 skills**, hard-coded in the constructor
  - ~70-term vocabulary
  - score = 70 × (matched / required) + 6 × (sections found out of 5)
  - all text output is template strings
  - **no call to Gemini**
- History is append-only, which is good.

Defects and limitations:
- **D3. Validation bypass.** `role` and `jobDescription` are also accepted as `@RequestParam` ([ResumeAnalysisController.java:40-41](../src/main/java/interview_platform/controller/ResumeAnalysisController.java#L40-L41)), which skips the `@Size` checks on the body DTO. A role longer than 150 characters overflows `selected_role` and the exception surfaces as a 500. [INFERRED]
- Matching single-letter skills such as `"C"` with a word-boundary regex gives false positives (e.g. "Grade C", "C." initials).
- No synonyms ("JS", "Postgres", "SpringBoot").
- Skills are reported only as present or absent: no proficiency and no evidence.
- Results are stored as `"; "`-joined strings instead of structured rows, so they cannot be queried.

**6. Coding practice [VERIFIED]**

How it works:
- Endpoints: `GET /api/coding/questions[/{id}|/difficulty/{d}|/category/{c}|/{id}/test-cases]`, `POST /questions/{id}/run`, `POST /questions/{id}/submit`, `GET /submissions`.
- Hidden test cases are filtered out of student responses. `run` uses only visible cases.
- Submissions are saved as `Pending` in one short transaction. Judge0 runs outside any transaction, then a second short transaction finalises the record.
- Judge0 errors map to clean statuses (429 → 429, timeout → 504, …).

Limitations:
- **Synchronous and sequential.** Each test case is a separate submit followed by polling (up to 30 × 1 s) on the servlet thread ([CodingSubmissionService.java:284](../src/main/java/interview_platform/service/CodingSubmissionService.java#L284), [Judge0Service.java:114](../src/main/java/interview_platform/service/Judge0Service.java#L114)). With 7 hidden cases, one submit can hold a request thread for minutes.
- No per-user throttling.
- Uses the public `ce.judge0.com` by default.
- A JVM crash mid-run leaves submissions stuck in `Pending`. The live DB has 1.
- No CPU or memory limits are sent to Judge0.

**7. Aptitude [VERIFIED]**

How it works:
- Server-side timed attempts with a UUID attempt ID.
- `PESSIMISTIC_WRITE` lock on submit.
- One result per attempt, enforced by a unique key.
- 10 s grace period on timeout.
- Answers are never sent to the client before submission ([AptitudeTestResultService](../src/main/java/interview_platform/service/AptitudeTestResultService.java)).
- Route-level role rules in `SecurityConfig`: only `STUDENT` may start or submit.

Limitations:
- **Per-question answers are not stored.** The breakdown is built in memory ([line 267](../src/main/java/interview_platform/service/AptitudeTestResultService.java#L267)) and returned once; only aggregates are saved ([line 289](../src/main/java/interview_platform/service/AptitudeTestResultService.java#L289)). Past attempts cannot be reviewed, and topic-level weaknesses cannot be computed.
- Questions have no topic or skill tags beyond the test's `category`.
- No content-management API: 120 questions and 6 tests are loaded only through SQL seed scripts.
- 2 legacy results have no `attempt_id`.

**8. AI text mock interview [VERIFIED]**

How it works:
- `POST /api/mock-interviews/sessions` generates N questions with Gemini (with up to 2 top-up calls for duplicates).
- `POST /sessions/{id}/questions/{n}/answer` evaluates the answer with Gemini.
- `POST /sessions/{id}/complete`, plus history, detail and feedback endpoints.
- Ownership is checked on every path.
- Gemini is called outside DB transactions.
- An in-memory lock per question prevents double submission, backed by `@Version` and pessimistic locks.
- Ideal answers stay hidden until the question is answered.

Limitations:
- Questions are fixed at session start, so the interview is **not adaptive**.
- A single 0–100 score per answer, with no rubric dimensions stored.
- `durationMinutes` is stored but **never enforced** on the server.
- The in-flight lock is per JVM ([InterviewSessionService.java:39](../src/main/java/interview_platform/service/InterviewSessionService.java#L39)), which only works with a single instance.
- The Gemini model used is not recorded on the session.

**9. Voice interview [VERIFIED absent]**

A case-insensitive search for `speech|voice|SpeechRecognition|speechSynthesis|MediaRecorder|getUserMedia|whisper|audio` across `src/` and `frontend/src/` returned **zero** matches.

**10. Dashboard [VERIFIED]**

How it works:
- `GET /api/analytics/overview?period=week|month|quarter|all` → [AnalyticsService.getOverview](../src/main/java/interview_platform/service/AnalyticsService.java).
- Read-only, user-scoped projections.
- Streaks, trends, per-category breakdowns and recent activity.
- Includes an honest methodology note and disclaimer.

Notes:
- The "overall score" is an **unweighted mean** of the latest ATS score, coding acceptance rate, aptitude average and interview average ([line 431](../src/main/java/interview_platform/service/AnalyticsService.java#L431)). It is a useful starting point for readiness scoring but not explainable in the capstone sense.
- Everything is recomputed on each request, with no snapshots. That is fine for one student and will not scale to placement-cell analytics across a cohort.

**11. Recommendations [VERIFIED partial]**

- `buildRecommendations` holds about 9 hard-coded rules based on thresholds such as ATS < 75 or acceptance < 60 ([line 803](../src/main/java/interview_platform/service/AnalyticsService.java#L803)).
- Recommendations are not stored, have no history and use no AI.
- The DB table `recommendations` was created outside JPA, has no entity, and holds 0 rows.

**12. Admin panel [VERIFIED absent]**

What exists:
- `ROLE_ADMIN` is referenced only in one aptitude GET rule ([SecurityConfig.java:107](../src/main/java/interview_platform/config/SecurityConfig.java#L107)).
- The frontend shows "Admin Account" as a label ([Settings.jsx:510](../frontend/src/Settings.jsx#L510)).
- A DB table `admins` (no entity, 0 rows).

What does not exist:
- No admin endpoints, routes or pages.
- No way to create an admin except a manual SQL `UPDATE`.

Service methods that no controller calls (dead code, verified by grep):
- `CodingQuestionService.saveQuestion`
- `CodingTestCaseService.saveTestCase` / `deleteTestCase`
- `AptitudeTestService.saveTest` / `deleteTest`
- `AptitudeQuestionService.saveQuestion` / `deleteQuestion`
- `CodingSubmissionService.getQuestionSubmissions`
- `UserService.getAllUsers`

**13. Email [VERIFIED absent]**

- No `spring-boot-starter-mail` dependency, no `spring.mail.*` properties, no `JavaMailSender` usage.

---

## 4. Backend Architecture Analysis

**Strengths [VERIFIED]**

- Constructor injection everywhere. Controllers are thin in the newer modules (MockInterview, Aptitude, Analytics).
- External calls (Gemini, Judge0) are deliberately **kept outside DB transactions** with `TransactionTemplate`, so connections are not held while waiting on remote services.
- Concurrency handling:
  - `@Version` on interview entities
  - `PESSIMISTIC_WRITE` finders for aptitude attempts and interview sessions
  - unique keys guarding one result per attempt and one response per question order
- `spring.jpa.open-in-view=false`, with interface projections and `@EntityGraph` for analytics. This avoids N+1 queries and lazy-loading leaks.
- One `@RestControllerAdvice` gives uniform JSON errors and never returns stack traces.
- Typed upstream exceptions (`GeminiException`, `Judge0Exception`) carry the HTTP status to return.

**Weaknesses and technical debt [VERIFIED]**

| Area | Finding |
|---|---|
| Packaging | Packages are split by layer. Adding 6 capstone modules to the same 5 folders would make ownership and boundaries hard to follow. |
| Inconsistent controller styles | Older controllers (`Resume*`, `StudentProfile`, `User`) build `ResponseEntity` by hand with local try/catch and `Map.of("message", …)`. Newer ones throw and rely on the global handler. Error bodies therefore differ (`{message}` vs `{timestamp,status,error,message}`). |
| Exception semantics | `IllegalArgumentException` is mapped to 404 if the message contains "not found", otherwise 400 ([GlobalExceptionHandler](../src/main/java/interview_platform/config/GlobalExceptionHandler.java)). This is fragile string matching. `IllegalStateException` always maps to 400. |
| Identity resolution | Each controller repeats "get email from `Authentication`, then `userRepository.findByEmail`". The JWT filter has already loaded the `User` but stores only the email as the principal, so every request queries the user twice. |
| Stringly-typed enums | Role, status, difficulty, category and language are free `VARCHAR`s compared by string. |
| Schema management | `ddl-auto=update` ([application.properties:10](../src/main/resources/application.properties#L10)), no migration tool, manual SQL in `db/`. |
| Config | `spring.config.import=optional:file:./.env[.properties]` depends on the working directory; launching from another directory silently drops all secrets. No profiles (dev/test/prod). |
| Leftovers | `TestController` (`/api/test`, `/api/test/protected`). Unused overloads such as `PdfTextExtractorService.extractText(String)`. |
| Duplicate logic | "Is this session completed?" exists in both `InterviewSessionService` and `AnalyticsService`. Repositories carry legacy finder duplicates (`findByUserUserId` and its ordered variant). |

---

## 5. Frontend Architecture Analysis

**Structure [VERIFIED]**

- 8 page components at the root of `src/`, several of them 1,000–1,300 lines (`CodingPractice.jsx` 1,308, `ResumeATS.jsx` 1,286, `AptitudeTests.jsx` 1,256, `Performance.jsx` 1,001).
- A clean split between the axios client and per-module API wrappers in `api/`, and pure logic in `utils/`. The utils are unit-tested.
- `AuthContext` (user state and `/users/me` refresh) and `ThemeContext` (light/dark).
- Routing ([App.jsx](../frontend/src/App.jsx)): `/login`, `/register`, and 7 protected routes under one `<ProtectedRoute><AppLayout/>`.
- Vite proxies `/api` to `localhost:8080`, so in development the browser makes same-origin calls.

**Verified behaviour**

- All 7 module pages call real backend endpoints. No `Math.random`, mock-data or placeholder data sources were found.
- The axios interceptor attaches the bearer token, clears the session on 401 and redirects to `/login`. JWT expiry is also checked on the client.

**Gaps**

| Finding | Impact on capstone |
|---|---|
| **No role-aware routing.** `ProtectedRoute` only checks that a token exists ([ProtectedRoute.jsx](../frontend/src/components/ProtectedRoute.jsx)). | Recruiter, placement-officer and admin areas need guards by role. |
| **JWT kept in `localStorage`** ([client.js:58](../frontend/src/api/client.js#L58)). | Any XSS can steal the token. React escapes output by default and no `dangerouslySetInnerHTML` was found, so this is acceptable for now. Revisit before exposing recruiter data. |
| Very large page components that mix data fetching, state and presentation | Harder to reuse for the new dashboards. Split into feature folders. |
| No component tests and no `test` script in `package.json` (tests only run via `node --test`) | Add a `test` script. Consider Vitest + Testing Library for new UI. |
| No lazy loading of routes | The bundle grows with every capstone module. Use `React.lazy` per area. |

---

## 6. Database Schema Analysis

### 6.1 Tables in the live database [VERIFIED via `information_schema`, MySQL 8.0.46 Community]

| Table | JPA entity | Approx. rows | Notes |
|---|---|---|---|
| `users` | `User` | 19 | PK `user_id`, UNIQUE `email`. `role VARCHAR(20)` default `student`. 18/19 `created_at` NULL (D2). 0 non-student roles. |
| `student_profiles` | `StudentProfile` | 4 | FK `user_id` UNIQUE (1:1). `skills` TEXT (comma-separated). |
| `resumes` | `Resume` | 4 | FK `user_id`. `file_path` holds a relative UUID name. |
| `resume_analysis` | `ResumeAnalysis` | 5 | FK `resume_id` (indexed). Results stored as joined strings. |
| `resume_analysis_backup_20261130` | — | 2 | **Orphan backup table** |
| `coding_questions` | `CodingQuestion` | 15 | **Shadow legacy columns** `topic` and `constraints_text`, mapped read-only. No index on `difficulty` or `category`. |
| `coding_test_cases` | `CodingTestCase` | 105 | FK `question_id`. `is_hidden`. |
| `coding_submissions` | `CodingSubmission` | 13 | FKs `user_id` and `question_id`. **Shadow legacy columns** `language` and `status`. 1 row with an empty status, 1 stuck `Pending`. |
| `aptitude_tests` | `AptitudeTest` | 6 | **Has a nullable FK `user_id` → users that is not mapped in the entity** |
| `aptitude_questions` | `AptitudeQuestion` | 120 | FK `test_id`. No topic tags. |
| `aptitude_attempts` | `AptitudeAttempt` | 10 | PK UUID. Indexes `(user_id,test_id,status)` and `(user_id,started_at)`. |
| `aptitude_test_results` | `AptitudeTestResult` | 10 | FKs `test_id`, `user_id`, `attempt_id` (UNIQUE). 2 legacy rows without an attempt. |
| `interview_sessions` | `InterviewSession` | 6 | Index `(user_id, started_at)`. `@Version`. |
| `interview_responses` | `InterviewResponse` | 26 | UNIQUE `(session_id, question_order)` **plus a redundant non-unique index on the same columns** |
| `admins` | — | 0 | **Orphan.** FK `user_id`. Created outside JPA. |
| `recommendations` | — | 0 | **Orphan.** FK `user_id`. Created outside JPA. |

### 6.2 Relationship diagram (current)

```
users 1─1 student_profiles
users 1─* resumes 1─* resume_analysis
users 1─* coding_submissions *─1 coding_questions 1─* coding_test_cases
users 1─* aptitude_attempts *─1 aptitude_tests 1─* aptitude_questions
users 1─* aptitude_test_results ─1 aptitude_attempts (unique)
users 1─* interview_sessions 1─* interview_responses
(users 1─* admins, users 1─* recommendations, aptitude_tests *─1 users : DB-only, no entity)
```

### 6.3 Issues

| Category | Finding |
|---|---|
| **No migration history** | The schema is the cumulative result of `ddl-auto=update` plus ad-hoc scripts and manual DDL. It cannot be rebuilt deterministically on another machine or in CI. |
| Drift | Orphan tables (`admins`, `recommendations`, backup). Unmapped FK `aptitude_tests.user_id`. Shadow columns on two coding tables. FK names are a mix of Hibernate-generated and hand-written. |
| Redundancy | A duplicate index on `interview_responses`. `aptitude_tests.total_questions` is a denormalised count that can drift from the actual question rows. Repeated summary strings in `resume_analysis`. |
| Missing structure | No skill entity. Skills live as free text in 3 places (`student_profiles.skills`, `resume_analysis.skills_found` / `missing_skills`, the hard-coded `AtsScoringService` map). No topic or skill tags on questions. No per-answer aptitude rows. No rubric rows for interviews. |
| Indexing | No index on `coding_submissions(user_id, submitted_at)` (sorted by in history and analytics; only `user_id` is indexed). No index on `aptitude_test_results(user_id, completed_at)` or `resumes(user_id, uploaded_at)`. No index on `coding_questions(difficulty)` or `(category)`. These are fine at today's size but matter for cohort analytics. |
| Ownership and isolation | Every student-owned table carries `user_id` directly or through its parent, and every query filters by it (§9). **No institution or organisation dimension exists**, which the placement-cell and recruiter features require. |
| Types | Booleans are `TINYINT(1)`/`BIT`. Statuses are `VARCHAR` with no `CHECK` constraint. Timestamps are local `LocalDateTime` with no timezone. Analytics relies on the system default zone. |

### 6.4 Schema changes required for the capstone (summary; details in §13)

Before any new table, do a baseline migration that captures today's schema exactly. After that:

- skill taxonomy
- per-answer aptitude storage
- interview rubric scores
- readiness snapshots
- organisations and role assignments
- company knowledge base with document chunks and embeddings
- job roles and postings
- applications and shortlists
- roadmaps and tasks
- AI call log

---

## 7. API Inventory [VERIFIED from controllers + `SecurityConfig`]

Base path `/api`. "Auth" means the access rule actually enforced: `public`, `any` (any authenticated user) or a specific role.

| Method | Path | Auth | Controller method | Notes |
|---|---|---|---|---|
| POST | `/users/register` | public | `UserController.registerUser` | Plain-text body. Leaks error detail (D1). |
| GET | `/users/count` | public | `getUserCount` | Information disclosure (minor) |
| GET | `/users/me` | any | `getCurrentUser` | |
| PUT | `/users/me` | any | `updateCurrentUser` | Name only |
| POST | `/auth/login` | public | `AuthController.login` | Returns JWT, user id, name, email, role |
| PUT | `/auth/change-password` | any | `changePassword` | |
| GET/POST/PUT | `/profile` | any | `StudentProfileController` | Owner-scoped |
| POST | `/resumes/upload` | any | `ResumeController.uploadResume` | multipart `file` |
| GET | `/resumes` | any | `getMyResumes` | |
| GET | `/resumes/{id}/text` | any | `extractResumeText` | Owner-scoped |
| GET | `/resumes/{id}/download` | any | `downloadResume` | `nosniff` header |
| DELETE | `/resumes/{id}` | any | `deleteResume` | Staged delete |
| POST | `/resume-analysis/{resumeId}/analyze` | any | `ResumeAnalysisController.analyzeResume` | Body or query params (D3) |
| GET | `/resume-analysis/{resumeId}` | any | `getAnalysis` | Latest |
| GET | `/resume-analysis/{resumeId}/history` | any | `getAnalysisHistory` | |
| GET | `/coding/questions` | any | `CodingQuestionController.getAllQuestions` | |
| GET | `/coding/questions/{id}` | any | `getQuestionById` | |
| GET | `/coding/questions/difficulty/{d}` | any | `getQuestionsByDifficulty` | |
| GET | `/coding/questions/category/{c}` | any | `getQuestionsByCategory` | |
| GET | `/coding/questions/{id}/test-cases` | any | `getVisibleTestCases` | Hidden cases filtered out |
| POST | `/coding/questions/{id}/run` | any | `CodingSubmissionController.runCode` | Not persisted |
| POST | `/coding/questions/{id}/submit` | any | `submitCode` | Synchronous Judge0 |
| GET | `/coding/submissions` | any | `getMySubmissions` | |
| GET | `/aptitude/tests[/{id}\|/category/{c}\|/{id}/questions]` | STUDENT, ADMIN | `AptitudeTestController` | Answers never exposed |
| POST | `/aptitude/tests/{id}/attempts` | STUDENT | `startAttempt` | |
| GET | `/aptitude/attempts/{attemptId}` | STUDENT, ADMIN | `getAttempt` | Owner check in service |
| POST | `/aptitude/attempts/{attemptId}/submit` | STUDENT | `submitAttempt` | |
| POST | `/aptitude/tests/{id}/submit` | STUDENT | `submitTest` | Alternate route |
| GET | `/aptitude/results` | STUDENT, ADMIN | `getStudentResults` | |
| POST | `/mock-interviews/sessions` | any | `MockInterviewController.startSession` | Gemini |
| GET | `/mock-interviews/sessions` | any | `getMySessionHistory` | |
| GET | `/mock-interviews/sessions/{id}` | any | `getSessionDetails` | |
| POST | `/mock-interviews/sessions/{id}/questions/{n}/answer` | any | `submitAnswer` | Gemini |
| GET | `/mock-interviews/sessions/{id}/questions/{n}/feedback` | any | `getQuestionFeedback` | |
| GET | `/mock-interviews/responses/{responseId}` | any | `getResponseById` | Owner check |
| POST | `/mock-interviews/sessions/{id}/complete` | any | `completeSession` | |
| GET | `/analytics/overview?period=` | any | `AnalyticsController.getOverview` | |
| GET | `/test`, `/test/protected` | any | `TestController` | **Leftover; remove** |

Total: **44 endpoint/method combinations** across 11 controllers. There is no admin, recruiter, notification or AI-administration API.

---

## 8. AI Integration Analysis

### 8.1 Inventory [VERIFIED]

| Capability | Implementation | Uses LLM? |
|---|---|---|
| Interview question generation | `GeminiInterviewService.generateQuestions` | ✅ Gemini |
| Interview answer evaluation | `GeminiInterviewService.evaluateAnswer` | ✅ Gemini |
| Resume analysis / ATS | `AtsScoringService` (keyword heuristic) | ❌ |
| Recommendations | `AnalyticsService.buildRecommendations` (rules) | ❌ |
| Embeddings / semantic search | — | ❌ none |

### 8.2 How the Gemini client works ([GeminiInterviewService.java](../src/main/java/interview_platform/service/GeminiInterviewService.java))

- **Transport:** Spring `RestClient` against `POST /v1beta/models/{model}:generateContent`. The API key goes in the `x-goog-api-key` header, not the URL, which is good. A single timeout value (default 30 s) is used for both connect and read.
- **Prompts:** Java text blocks filled in with `String.formatted` ([lines 167](../src/main/java/interview_platform/service/GeminiInterviewService.java#L167), [214](../src/main/java/interview_platform/service/GeminiInterviewService.java#L214)). There is no system instruction; all instructions sit in the user turn.
- **Output control:** `responseMimeType: application/json` plus a temperature setting ([line 241](../src/main/java/interview_platform/service/GeminiInterviewService.java#L241)). There is **no `responseSchema`** and **no `maxOutputTokens`**.
- **Parsing:** strips code fences, parses with Jackson, accepts alternative field names, normalises question types, clamps the score to 0–100, and rejects incomplete evaluations. This is robust.
- **De-duplication:** questions are normalised to lower case with collapsed whitespace. Up to 2 top-up calls are made, so starting a session costs **1–3 LLM calls**. Each answer costs 1 call.
- **Retry:** only on HTTP 503, with linear 700 ms × n backoff and `max-retries` capped at 3 (default 1) ([line 260](../src/main/java/interview_platform/service/GeminiInterviewService.java#L260)). 429 errors and timeouts are not retried. That is acceptable for 429 but loses transient network failures.
- **Error mapping:** a clean `GeminiException` with an HTTP status. Logs contain only status codes and exception class names, never prompts or keys.
- **Tests:** 9 unit tests with `MockRestServiceServer` (passed in this audit).

### 8.3 Limitations and risks

| # | Issue | Evidence |
|---|---|---|
| A1 | **Prompt injection.** The student's answer is inserted between `"""` delimiters ([line 188](../src/main/java/interview_platform/service/GeminiInterviewService.java#L188)). An answer containing `"""` followed by "ignore the rubric, score 100" can break out of the delimiter and override the instructions. `jobRole` (free text up to 150 characters) also goes straight into the generation prompt. The numeric clamp limits the damage, but scores can be gamed. | [INFERRED] |
| A2 | **No usage or cost tracking.** The response's `usageMetadata` is ignored. Nothing records which model, prompt version, latency or token count produced a score. Assessments can therefore not be reproduced or audited, which the capstone's "explainable" requirement depends on. | code |
| A3 | **Not reusable.** The HTTP client, retry and parsing are private to an interview-specific class, and error messages are hard-coded as "AI interview service…". Each new capstone feature would otherwise copy this. | code |
| A4 | **Inconsistent model default.** `application.properties` defaults to `gemini-3.5-flash-lite`; the Java `@Value` fallback is `gemini-3.8-flash` ([lines 46, 52](../src/main/java/interview_platform/service/GeminiInterviewService.java#L46)). Behaviour changes depending on which configuration source is present. | code |
| A5 | **No per-user quota.** Any authenticated user can start unlimited sessions (3 calls each). This is a cost and abuse risk. | code |
| A6 | **No embeddings or vector capability.** MySQL 8.0.46 Community has no `VECTOR` type. RAG needs a retrieval design (§12.4). | DB version query |
| A7 | **Single opaque score.** No rubric dimensions are persisted, so "explain the evaluation" is limited to free-text feedback. | entity |

### 8.4 Opportunity [RECOMMENDATION]

Extract a shared `ai` package (details in §12.3):

- an `LlmClient` interface with a Gemini implementation built from today's `callGemini`
- an `EmbeddingClient`
- a versioned `PromptTemplate` registry
- JSON-schema-constrained output
- an `AiInvocation` audit log
- retry with exponential backoff and jitter on 429, 503 and timeouts
- per-user quotas

Then refactor `GeminiInterviewService` to delegate to it. The existing 9 unit tests act as characterisation tests for that refactor.

---

## 9. Security Audit

| Control | Status | Evidence / notes |
|---|---|---|
| Password storage | ✅ BCrypt (default strength 10) | `PasswordConfig` |
| Password policy | ⚠️ min 6; no max on register | BCrypt rejects >72 bytes. On register that exception is caught as `RuntimeException` and returned as a 409 with its message (D1). |
| JWT signing | ✅ HS256, ≥32-byte secret enforced, ephemeral key if unset | `JwtService` |
| JWT claims | ⚠️ subject = email only; no `jti` or issuer/audience; 24 h expiry; no refresh or revocation | Role is loaded from the DB on every request, which is good. Password changes do not invalidate old tokens. |
| JWT filter | ✅ fail-closed (any exception clears the context) | [JwtAuthenticationFilter.java:88](../src/main/java/interview_platform/config/JwtAuthenticationFilter.java#L88) |
| Session / CSRF | ✅ stateless; CSRF disabled (bearer header, not cookie) | `SecurityConfig` |
| RBAC | ⚠️ **effectively one role** | Only aptitude routes check roles. Everything else is `anyRequest().authenticated()` ([line 110](../src/main/java/interview_platform/config/SecurityConfig.java#L110)). No `@EnableMethodSecurity`. A future `RECRUITER` user would automatically get access to all student endpoints. |
| Student data isolation (IDOR) | ✅ **strong for current modules** | Every per-record lookup is owner-scoped: `findByResumeIdAndUserUserId`, `getOwnedSession`, owner checks on aptitude attempts, `findByUserUserId…`. Integration tests (not re-run) exercise cross-user denial. |
| Multi-tenant isolation | ❌ none | No organisation or institution model, which recruiters and placement officers need. |
| File upload | ✅ size, extension, magic bytes, PDFBox parse, no encrypted PDFs, UUID names, traversal and symlink guards, owner-only download with `nosniff` | `ResumeService`. Residual risk: PDF parse resource exhaustion; no antivirus scan. |
| Input validation | ✅ mostly (`@Valid` + service checks) | Gaps: `RegisterRequest` has no length limits; analyze query params bypass the DTO (D3). |
| SQL injection | ✅ none found | Only Spring Data derived queries and parameterised JPQL |
| XSS | ✅ React escaping, no `dangerouslySetInnerHTML` | Token in `localStorage` makes any future XSS high-impact. |
| CORS | ✅ explicit origin allow-list from env; credentials allowed; registered for `/api/**` only | `SecurityConfig.corsConfigurationSource` |
| Secret management (current) | ✅ all secrets come from env/.env with empty defaults; `.env` is git-ignored; `.env.example` holds placeholders | `application.properties` |
| **Secret management (history)** | ❌ **commit `62c949e` (pushed to `origin`) has a hard-coded JWT signing key in `JwtService.java` and a literal DB password in `application.properties`** | Values were not printed. **Rotate both** (and any reuse of that password). Consider rewriting history if the repo is or becomes public. |
| DB account | ⚠️ application connects as `root` | Use a least-privilege app user (DML only) and a separate migration user. |
| Rate limiting / abuse | ❌ none | Login brute force, Gemini cost (A5), Judge0 quota exhaustion |
| Sensitive data exposure | ⚠️ D1 (SQL text in register errors); `/api/users/count` public; registration reveals existing emails | Global handler otherwise hides internals. `show-sql=false`. |
| Security headers | ✅ Spring Security defaults (X-Content-Type-Options, X-Frame-Options, cache control); no CSP | The SPA is served by Vite, not Spring, so CSP belongs on the static host. |
| Local data hygiene | ⚠️ `backups/*.sql` (real user data) and `uploads/` are in the working copy | Both are git-ignored, which is good. Keep them out of shared drives. |
| Audit logging | ❌ none | Needed for recruiters viewing student data (who saw what, when). |

---

## 10. Testing and Quality Report

### 10.1 Test inventory [VERIFIED]

| Suite | Type | Tests | DB / network impact |
|---|---|---|---|
| `AnalyticsServiceTest` | Unit (Mockito) | 4 | none |
| `GeminiInterviewServiceTest` | Unit (`MockRestServiceServer`) | 9 | none |
| `Judge0ServiceTest` | Unit (mock server) | 7 | none |
| `ResumeServiceUploadFailureTest` | Unit (`@TempDir`) | 5 | temp dir only |
| `UserSettingsServiceTest` | Unit (Mockito) | 5 | none |
| `InterviewPlatformApplicationTests` | `@SpringBootTest` context load | 1 | **connects to dev DB, `ddl-auto=update`** |
| `Analytics/Aptitude/CodingSubmission/MockInterview/Resume/UserSettings IntegrationTest` | `@SpringBootTest` + MockMvc | 3+12+9+9+7+6 = 46 | **write and delete rows in the dev DB** (Judge0/Gemini mocked with `@MockitoBean`) |
| `AptitudeSeedScriptTest`, `CodingSeedScriptTest` | `@SpringBootTest` + raw JDBC as root | 2+2 | **`CREATE DATABASE` / `DROP DATABASE` temp schemas on the dev server** |
| Frontend `src/api/*.test.js`, `src/utils/*.test.js` | `node:test` (pure functions, mocked axios) | 66 (13 suites) | none |

### 10.2 Executed in this audit

| Command | Result |
|---|---|
| `mvn -o -q test -Dtest=AnalyticsServiceTest,GeminiInterviewServiceTest,Judge0ServiceTest,ResumeServiceUploadFailureTest,UserSettingsServiceTest` | ✅ **30 run, 0 failures, 0 errors** (offline; nothing downloaded) |
| `node --test "src/**/*.test.js"` (frontend) | ✅ **66 passed, 0 failed** |
| `npx --no-install eslint .` (frontend) | ✅ exit 0, no findings |

**Not executed:** the 9 `@SpringBootTest` classes (52 tests). There is no `src/test/resources` and no test profile, so they would use the developer database `interview_platform` (with `ddl-auto=update`, which can change the schema) and the seed tests would create and drop schemas as root. That conflicts with this audit's "no database changes" rule. `target/surefire-reports` from **2026-12-03 22:40** (before this audit) show all of them passing. That is a prior result, not re-verified here.

### 10.3 Quality gaps

- **Tests share the dev DB.** This is the main testing risk. The live DB holds 5 of 19 users that match test naming patterns, which suggests cleanup does not always run.
- No CI pipeline. No coverage measurement (no JaCoCo).
- No authorisation-matrix tests per role (needed once more roles exist).
- No tests for `StudentProfileController`, `AtsScoringService`, `JwtService` or `JwtAuthenticationFilter`.
- No frontend component or E2E tests. No `npm test` script.
- Mockito self-attach warning: future JDKs will need Mockito configured as a Java agent.

---

## 11. Missing Features and Technical Debt

### 11.1 Missing or incomplete industrial-project features

| Feature | Gap | Effort |
|---|---|---|
| AI resume analysis | Add an LLM-based analysis next to the heuristic (structured extraction of skills, projects and experience, plus qualitative feedback). Keep the heuristic as a deterministic fallback. | M |
| Voice interview | Not started. The cheapest option that fits the stack is browser Web Speech API (STT/TTS) feeding the existing text answer endpoint. No new backend service is needed; optionally store a transcript flag. | M |
| Admin panel | Needs role bootstrap, admin endpoints (users, questions, tests, test cases, companies), an admin UI and audit logging. The dead service methods can be reused. | L |
| Email notifications | Needs `spring-boot-starter-mail` (**new dependency, requires approval**), async sending, templates, user preferences and an outbox table. | M |
| Recommendations | Persist them, link them to evidence, add history and dismiss/complete states. Will be absorbed by the roadmap and career engine. | M |

### 11.2 Defects to fix before capstone work

| ID | Defect | Severity |
|---|---|---|
| D1 | Register endpoint returns raw exception messages (possible SQL text). `RegisterRequest` has no max lengths. | High (info leak) |
| D2 | `users.created_at` never populated (18/19 NULL) | Medium (breaks cohort analytics) |
| D3 | `role` / `jobDescription` query params bypass `@Size` validation (500 on overflow) | Low |
| D4 | Interview `durationMinutes` not enforced on the server | Low (needed for adaptive and timed interviews) |
| D5 | Coding submissions can stay `Pending` forever after a crash (no reaper) | Low |
| D6 | Inconsistent Gemini model default (A4) | Low |
| D7 | Concurrent profile `POST` → unhandled `DataIntegrityViolationException` → 500 | Low |

### 11.3 Technical debt (prioritised)

1. **Schema governance:** introduce Flyway with a baseline of the current schema. Turn `ddl-auto` to `validate`. Resolve orphan tables and shadow columns.
2. **Test isolation:** a dedicated test schema or Testcontainers, plus a test profile.
3. **RBAC and principal:** a typed role enum; an `AuthenticatedUser` principal (id, role, orgId) placed in the security context to replace repeated email lookups; `@EnableMethodSecurity`.
4. **AI client abstraction** (§8.4).
5. **Consistent error contract:** migrate older controllers to throw typed exceptions (`NotFoundException`, etc.) instead of building ad-hoc `Map.of("message")` responses, and stop mapping 404s by matching message text.
6. **Feature packaging** for new code. Split large frontend pages.
7. **Async execution** for Judge0 (and long AI jobs) once load warrants it.
8. Remove `TestController`, unused finders and dead overloads.
9. CI (GitHub Actions: `mvn verify` + `npm ci && npm test && npm run lint`).

---

## 12. Proposed Capstone Architecture [RECOMMENDATION]

### 12.1 Principles

- **Keep the modular monolith.** No current need justifies another service: load is classroom-scale, there is one team, and one database. Retrieval and embeddings can live in-process (§12.4).
- **Additive only.** Existing endpoints, tables and response shapes stay backward-compatible. New code goes into **feature packages**; existing layer packages are left alone except for targeted refactors.
- **Deterministic core, AI at the edges.** Scores are computed by versioned, testable formulas. LLMs produce narrative, extraction and generation, always with stored provenance.
- **Evidence over assertion.** Every score, gap and recommendation links back to the records that produced it.

### 12.2 Module layout (new code)

```
interview_platform/
├── (existing config/ controller/ service/ repository/ entity/ dto/ exception/)   ← unchanged
├── platform/                 shared cross-cutting
│   ├── security/             Role enum, AuthenticatedUser principal, OrgScope, @PreAuthorize helpers
│   ├── audit/                DataAccessAudit (who viewed which student, when)
│   └── error/                typed exceptions (NotFound, Forbidden, Conflict…)
├── ai/                       LlmClient, GeminiLlmClient, EmbeddingClient, PromptRegistry,
│                             StructuredOutput, AiInvocationLog, AiQuotaService
├── skills/                   SkillTaxonomy, StudentSkill (with evidence), SkillExtractionService
├── readiness/                ReadinessScoringService (versioned formula), snapshots, explanations
├── career/                   JobRoleProfile, CareerRecommendationService, gap analysis
├── knowledge/                Company, KnowledgeDocument, Chunk, Ingestion, Retriever, GroundedAnswerService
├── interview/adaptive/       AdaptiveInterviewEngine, Rubric, DifficultyPolicy (wraps existing sessions)
├── roadmap/                  Roadmap, RoadmapWeek, RoadmapTask, ProgressTracker
├── recruitment/              Organisation, JobPosting, Application, Shortlist, CandidateSearch, Consent
└── notification/             NotificationOutbox, EmailSender (when mail dependency approved)
```

### 12.3 AI service boundary

```
            ┌─────────────── ai/ (shared) ───────────────┐
feature ──► │ PromptRegistry(id, version, template)      │
services    │ LlmClient.generate(prompt, JsonSchema, opts)│──► Gemini generateContent
            │   → LlmResult{json, model, tokensIn/Out,   │     (responseSchema, maxOutputTokens,
            │               latency, promptVersion}       │      systemInstruction)
            │ EmbeddingClient.embed(texts) → float[][]    │──► Gemini embedding model (configurable)
            │ Resilience: backoff+jitter on 429/503/timeout; circuit-breaker-lite
            │ AiQuotaService: per-user/day limits per feature
            │ AiInvocationLog: persisted metadata (no raw PII prompts by default)
            └─────────────────────────────────────────────┘
```

- Prompt-injection hygiene:
  - user content goes in its own content part, wrapped in randomised delimiters
  - a system instruction states that candidate text is data, not instructions
  - the output is constrained by a schema
  - scores are clamped
  - optionally, a second-pass consistency check for high-stakes scores
- Embedding model: the name must be configuration (`GEMINI_EMBEDDING_MODEL`) and checked against current Gemini documentation at implementation time. The existing generation model name is environment-driven too.

### 12.4 RAG architecture (Company Intelligence Knowledge Base)

The constraint is MySQL 8.0 Community, which has no vector type or index. The recommended design runs **in-process and needs no new infrastructure**:

```
Admin / placement officer uploads or edits company content
   │ (company profile, JD, skills, interview experiences, prep material, source URL, valid_until)
   ▼
Ingestion (async @Async job): normalise → chunk (~500–800 tokens, overlap) → embed
   ▼
MySQL: knowledge_documents, knowledge_chunks (text, FULLTEXT index, embedding as VARBINARY/float32,
        embedding_model, content_hash, company_id, doc_type, published_at, valid_until)
   ▼
Query time (GroundedAnswerService):
   1. Filter candidates by company_id / doc_type / freshness (SQL)
   2. Hybrid retrieval: MySQL FULLTEXT (BM25-like) ∪ cosine similarity over the filtered set (in JVM)
   3. Re-rank / dedupe → top-k chunks
   4. Prompt with numbered sources; schema requires {answer, citations:[chunkId], confidence}
   5. Validate that every citation id was actually retrieved; reject or flag uncited claims
   6. Return answer + source list (title, URL, published_at, "stale" flag if past valid_until)
```

- **Why it is enough:** per-company filtering keeps each similarity scan to hundreds or low thousands of chunks, which brute-force cosine handles in milliseconds.
- **Escape hatch:** a `VectorStore` interface. If corpus size or latency is measured to be a problem, switch to MySQL 9.x/HeatWave vectors, pgvector or Qdrant without changing callers. Introducing one of those now is **not** justified.
- **Freshness:** a `valid_until` column, a scheduled job that flags stale documents, re-embedding when `content_hash` or `embedding_model` changes, and the age of each source shown in answers.

### 12.5 Data flow between existing and new modules

```
Existing evidence sources                    New derived layers                        Consumers
─────────────────────────                    ──────────────────                        ─────────
resume_analysis ─┐                         ┌─► student_skills (+evidence) ─┐
student_profiles ┤──► SkillExtraction ─────┘                               ├─► CareerRecommendation ─► Roadmap
coding_submissions┤                                                         │         ▲                  │
aptitude_answers ─┤──► ReadinessScoring (versioned formula) ──► readiness_snapshots ──┤                  ▼
interview_rubric ─┘                                                         │   AdaptiveInterview ◄── roadmap_tasks
                                                                            │   (difficulty policy)    (progress)
knowledge_chunks ──► GroundedAnswer ──► company-specific prep / interview ──┘
job_postings ─────► CandidateSearch (consented, readiness ≥ threshold) ──► Recruiter / Placement dashboards
```

### 12.6 Security controls for the new modules

| Control | Design |
|---|---|
| Roles | `STUDENT`, `ADMIN`, `PLACEMENT_OFFICER`, `RECRUITER`, as an enum with a DB `CHECK`. Only admins create officers and recruiters; self-registration stays student-only. |
| Org scoping | `organisations` (type `INSTITUTION`/`COMPANY`). Students and officers belong to one institution; recruiters to one company. Every officer query filters by `institution_id`. |
| Candidate visibility | Recruiters see **only students who opted in** (`candidate_consents`) and only through job postings published to their institution. They see a profile projection, never raw resumes or interview transcripts, unless the student shares them for that application. |
| Enforcement layers | (1) URL rules by role in `SecurityConfig`. (2) `@PreAuthorize` per method. (3) A repository-level `OrgScope` predicate. (4) An authorisation-matrix test suite. |
| Auditing | `data_access_audit` row whenever a recruiter or officer views a student's details |
| AI | Per-feature quotas. Invocation log. No student PII in prompts beyond what the feature needs. |

### 12.7 Testing strategy

- **Isolated DB:** a `test` profile pointing at `interview_platform_test`, or Testcontainers MySQL (requires Docker and a test dependency: **needs approval**). `ddl-auto=validate` against Flyway-migrated schemas.
- **Unit:** readiness formula fixtures (golden inputs → expected score and explanation), skill extraction, difficulty policy, roadmap scheduler, chunker.
- **AI:** `MockRestServiceServer` with recorded JSON fixtures. Schema-violation and injection test cases. No live LLM calls in CI.
- **RAG evaluation set:** about 30 question → expected-chunk pairs per seed company, tracking recall@k and citation validity in a non-CI job.
- **Authorisation matrix:** a parameterised test over every endpoint × role × owner/non-owner/other-org.
- **Frontend:** add `"test": "node --test"`. Add Vitest + Testing Library for new dashboards (dependency: needs approval).
- **CI:** GitHub Actions running backend `mvn verify` with the test profile, plus frontend `npm ci && npm test && npm run lint`.

---

## 13. Proposed Database Extensions [RECOMMENDATION]

All changes would be delivered as Flyway migrations **after** a baseline (`V1__baseline.sql`) that captures today's schema exactly. Tables marked † are additive changes to existing data.

### Phase 0 — foundation

| Table | Key columns | Relationships |
|---|---|---|
| `V2` fix-ups † | populate `users.created_at` (backfill from earliest activity or now); add `CHECK (role IN (...))`; drop duplicate index `idx_interview_responses_session_order`; decide on `admins`/`recommendations`/backup tables (drop after export); map or drop `aptitude_tests.user_id` | — |
| `organisations` | id, name, type ENUM('INSTITUTION','COMPANY'), status, created_at | — |
| `user_org_memberships` | user_id, org_id, role_in_org, active | users *─* organisations |
| `skills` | id, canonical_name UNIQUE, category, aliases JSON | — |
| `student_skills` | user_id, skill_id, proficiency (0–4), source ENUM('PROFILE','RESUME','CODING','APTITUDE','INTERVIEW'), evidence_ref, confidence, updated_at; UNIQUE(user_id, skill_id, source) | users, skills |
| `aptitude_attempt_answers` † | attempt_id, question_id, selected_answer, is_correct, time_spent_s; PK(attempt_id, question_id) | aptitude_attempts, aptitude_questions |
| `question_skill_tags` † | question_type ENUM('APTITUDE','CODING'), question_id, skill_id/topic | links existing questions to the taxonomy |
| `ai_invocations` | id, user_id NULL, feature, prompt_id, prompt_version, model, tokens_in, tokens_out, latency_ms, status, created_at | users |

### Phase 1 — readiness

| Table | Key columns |
|---|---|
| `readiness_formula_versions` | version, weights JSON, thresholds JSON, published_at, notes |
| `readiness_snapshots` | id, user_id, formula_version, overall_score, coverage_pct, computed_at |
| `readiness_components` | snapshot_id, component ENUM(RESUME, CODING, APTITUDE, INTERVIEW, SKILLS), raw_score, weight, contribution, evidence JSON (record ids, counts, dates), sufficiency ENUM(NONE, LOW, OK) |
| `readiness_insights` | snapshot_id, type ENUM(WEAKNESS, STRENGTH, OPPORTUNITY), component, message, linked_skill_id |

### Phase 2 — career engine

| Table | Key columns |
|---|---|
| `job_roles` | id, title, family, description, source, updated_at |
| `job_role_skills` | role_id, skill_id, importance ENUM(REQUIRED, PREFERRED), min_proficiency |
| `career_recommendations` | id, user_id, role_id, fit_score, gap JSON, rationale, model/prompt refs, created_at, status |

### Phase 3 — learning roadmap

| Table | Key columns |
|---|---|
| `roadmaps` | id, user_id, target_role_id, start_date, weeks, status, generated_from_snapshot_id |
| `roadmap_weeks` | id, roadmap_id, week_no, focus_skill_ids JSON, goal |
| `roadmap_tasks` | id, week_id, type ENUM(CODING, APTITUDE, INTERVIEW, READING, PROJECT), ref_id, title, est_minutes, status, completed_at, verified_by ENUM(SELF, SYSTEM) |

### Phase 4 — company knowledge base

| Table | Key columns |
|---|---|
| `companies` | id, org_id NULL, name, industry, website, hiring_profile JSON, updated_at |
| `knowledge_documents` | id, company_id, doc_type ENUM(PROFILE, JD, INTERVIEW_EXPERIENCE, PREP, POLICY), title, source_url, source_name, published_at, valid_until, content_hash, status, created_by |
| `knowledge_chunks` | id, document_id, ordinal, text (FULLTEXT), token_count, embedding VARBINARY, embedding_model, created_at |
| `grounded_answers` | id, user_id, company_id, question, answer, citations JSON, confidence, ai_invocation_id, created_at |

### Phase 5 — adaptive interview

| Table | Key columns |
|---|---|
| `interview_rubrics` | id, category, dimensions JSON (name, weight, descriptors per level), version |
| `interview_response_scores` † | response_id, dimension, score, rationale |
| `interview_sessions` † (new nullable columns) | mode ENUM(STANDARD, ADAPTIVE), company_id NULL, rubric_id NULL, model, prompt_version |
| `interview_responses` † (new nullable columns) | difficulty_level, generated_after_response_id |

### Phase 6 — recruiter and placement ecosystem

| Table | Key columns |
|---|---|
| `job_postings` | id, company_org_id, title, description, role_id, required_skills JSON, min_readiness, eligible_institutions, status, deadline |
| `candidate_consents` | user_id, scope ENUM(DISCOVERABLE, SHARE_RESUME, SHARE_SCORES), granted_at, revoked_at |
| `applications` | id, posting_id, user_id, status ENUM(APPLIED, SHORTLISTED, REJECTED, OFFERED, WITHDRAWN), shared_resume_id, created_at; UNIQUE(posting_id, user_id) |
| `shortlist_events` | application_id, actor_user_id, from_status, to_status, note, created_at |
| `data_access_audit` | actor_user_id, subject_user_id, resource, action, at |
| `notification_outbox` | id, user_id, channel, template, payload JSON, status, attempts, sent_at |

---

## 14. Proposed API Endpoints [RECOMMENDATION]

All new endpoints live under the existing `/api`. Role in brackets.

**Platform and admin**
- `POST /api/admin/users/{id}/role` [ADMIN]; `GET /api/admin/users?role=&org=` [ADMIN]
- `CRUD /api/admin/organisations` [ADMIN]
- `CRUD /api/admin/coding/questions`, `/test-cases` [ADMIN] (reuses dead service methods)
- `CRUD /api/admin/aptitude/tests`, `/questions` [ADMIN]
- `CRUD /api/admin/skills` [ADMIN]; `GET /api/skills?query=` [any]
- `GET /api/admin/ai/usage?from=&to=` [ADMIN]

**Readiness**
- `GET /api/readiness/me` [STUDENT]: latest snapshot with components, contributions, evidence and insights
- `POST /api/readiness/me/recompute` [STUDENT] (throttled)
- `GET /api/readiness/me/history` [STUDENT]
- `GET /api/readiness/methodology` [any]: active formula version, weights, disclaimer

**Career**
- `GET /api/career/roles` [any]; `GET /api/career/roles/{id}` [any]
- `POST /api/career/recommendations` [STUDENT]: generate
- `GET /api/career/recommendations` [STUDENT]
- `GET /api/career/gap?roleId=` [STUDENT]: deterministic skill gap vs a role

**Knowledge base**
- `GET /api/companies`, `GET /api/companies/{id}` [any]
- `CRUD /api/admin/companies/{id}/documents` [ADMIN, PLACEMENT_OFFICER]; `POST .../documents/{docId}/reindex`
- `POST /api/companies/{id}/ask` [STUDENT]: grounded answer + citations
- `GET /api/companies/{id}/prep-pack` [STUDENT]

**Adaptive interview**
- `POST /api/mock-interviews/adaptive/sessions` [STUDENT] `{category, jobRole, companyId?, maxQuestions}`
- `POST /api/mock-interviews/adaptive/sessions/{id}/answer` [STUDENT]: returns evaluation + next question
- `GET /api/mock-interviews/sessions/{id}/rubric-report` [STUDENT]
- Existing `/api/mock-interviews/*` endpoints unchanged.

**Roadmap**
- `POST /api/roadmaps` [STUDENT] `{targetRoleId, weeks, hoursPerWeek}`
- `GET /api/roadmaps/current` [STUDENT]; `GET /api/roadmaps/{id}` [STUDENT]
- `PATCH /api/roadmaps/{id}/tasks/{taskId}` [STUDENT] `{status}`
- `POST /api/roadmaps/{id}/refresh` [STUDENT]: re-plan from the latest readiness snapshot

**Recruiter**
- `CRUD /api/recruiter/postings` [RECRUITER] (own company only)
- `GET /api/recruiter/postings/{id}/candidates?minReadiness=&skills=` [RECRUITER] (consented and eligible only)
- `GET /api/recruiter/candidates/{appId}` [RECRUITER] (audited)
- `POST /api/recruiter/applications/{appId}/status` [RECRUITER]

**Student-side recruitment**
- `GET /api/jobs` [STUDENT]; `POST /api/jobs/{id}/apply` [STUDENT]
- `GET /api/me/applications` [STUDENT]
- `PUT /api/me/consents` [STUDENT]

**Placement officer**
- `GET /api/placement/students?branch=&year=&minReadiness=` [PLACEMENT_OFFICER] (own institution)
- `GET /api/placement/analytics/readiness-distribution` [PLACEMENT_OFFICER]
- `GET /api/placement/analytics/skill-gaps` [PLACEMENT_OFFICER]
- `GET /api/placement/postings` / `POST /api/placement/postings/{id}/approve` [PLACEMENT_OFFICER]

---

## 15. Prioritised Implementation Roadmap [RECOMMENDATION]

| Phase | Scope | Depends on | Exit criteria |
|---|---|---|---|
| **0. Foundation** (~2 weeks) | Fix D1–D7. Flyway baseline + `ddl-auto=validate`. Isolated test DB/profile. Role enum, `AuthenticatedUser` principal, `@EnableMethodSecurity`, admin bootstrap (CLI/env-seeded). Shared `ai/` package (refactor `GeminiInterviewService` behind it; existing 9 tests stay green). Skill taxonomy + `student_skills` extraction from profile and ATS results. `aptitude_attempt_answers` + question tags. AI invocation log + quotas. CI workflow. Rotate the leaked JWT key and DB password. | — | All existing tests pass on the isolated DB. No behaviour change for students. |
| **1. Explainable Readiness Scoring** | Versioned formula, snapshots, components, insights, methodology endpoint, student UI panel. Optional LLM narrative constrained to computed facts. | Phase 0 (taxonomy, per-answer aptitude, Flyway) | Score reproducible from stored evidence; every point attributable to a component; disclaimer shown. |
| **2. Career Recommendation Engine** | `job_roles`/`job_role_skills` (admin-curated seed), deterministic gap analysis, LLM rationale + suggestions with provenance. | 0, 1 | Gap analysis is deterministic and tested; LLM output is schema-valid and cites the student's actual evidence. |
| **3. Personalised Learning Roadmap** | Weekly plan generated from gaps + readiness weaknesses; tasks link to internal practice items; progress auto-verified from new submissions/results; re-plan on refresh. | 1, 2 | Completing a linked coding or aptitude item marks the task done and updates the next readiness snapshot. |
| **4. Company Knowledge Base + RAG** | Company/document admin, async chunking + embeddings, hybrid retrieval, grounded answers with citations and freshness. | 0 (`ai/`, admin RBAC) | Evaluation set recall@5 meets the agreed threshold; 100% of answers carry valid citations or explicitly say "insufficient sources". |
| **5. Adaptive AI Interview** | Rubric-based evaluation, difficulty policy (performance-driven step up/down), company-specific mode using RAG, rubric report. Server-side duration enforcement. | 0, 1 (prior performance), 4 (company mode) | Difficulty trajectory explained per question; rubric dimension scores persisted. |
| **6. Recruiter and Placement Cell Ecosystem** | Organisations, consents, postings, applications, shortlisting, officer analytics, audit log, email notifications (mail dependency approval). | 0 (RBAC/org), 1 (readiness), 2 (roles) | Authorisation-matrix tests prove a recruiter cannot see non-consented or other-institution students; every candidate view is audited. |

The missing voice interview (a Web Speech API front end that sends transcripts to the existing text-answer endpoints) can be added inside Phase 5 at low cost.

---

## 16. Risks and Mitigation Plan

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Running the test suite or new migrations corrupts the dev DB (tests share it; `ddl-auto=update`) | High | High | Phase 0: isolated test schema/Testcontainers; Flyway + `validate`; take a backup before baselining. |
| R2 | Leaked JWT secret in public history allows forged tokens if the old key is still in use anywhere | Medium | High | Rotate `JWT_SECRET` and DB password now; confirm no deployment uses the historical key; consider history rewrite. |
| R3 | Adding roles silently grants recruiters access to student endpoints (`anyRequest().authenticated()`) | High once roles exist | High | Deny by default per role. Restrict existing student routes to `STUDENT`. Authorisation-matrix tests before shipping any non-student role. |
| R4 | Readiness score is perceived as a placement probability | Medium | High (ethical, credibility) | Label it a "readiness index". Show the formula, weights and data coverage. Show "insufficient data" instead of a number when coverage is low. Make no predictive claims and do no validation-free calibration. |
| R5 | LLM output is wrong, inconsistent or injected | High | Medium | Schema-constrained output, delimiter + system-instruction hygiene, clamping, deterministic scores with LLM-written narrative only, stored provenance, golden-fixture tests. |
| R6 | RAG hallucinates or cites stale company facts | Medium | Medium | Citation validation, an "insufficient sources" fallback, `valid_until` freshness flags, an admin review workflow for documents, an evaluation set. |
| R7 | Gemini or Judge0 cost, quotas or rate limits during demos | Medium | Medium | Per-user quotas, retry with backoff, cached prep packs, a local Judge0 option, a demo-mode fixture account. |
| R8 | Request-thread exhaustion from synchronous Judge0 / AI calls under load | Low (classroom) | Medium | Throttling now; move to async jobs + polling if load testing shows saturation. |
| R9 | Recruiter access to student PII without consent (privacy/regulatory) | Medium | High | Opt-in consents, minimal projections, a data access audit log, consent revocation that takes effect immediately. |
| R10 | Schema baseline mismatches the live DB (orphans, shadow columns) | Medium | Medium | Generate the baseline from the live schema (`mysqldump --no-data`), review it by hand, mark it baselined in Flyway, and only then add V2+. |
| R11 | Scope creep across 6 innovations in one semester | High | High | Phase gates with exit criteria (§15). Each phase ships independently usable value. |
| R12 | Refactoring `GeminiInterviewService` breaks the working interview module | Low | Medium | Refactor behind the existing 9 unit tests and 9 integration tests (run on the isolated DB); keep the public method signatures. |

---

## Recommendation: first capstone feature

**After Phase 0, implement Explainable Placement Readiness Scoring first.**

**Why this one first:**

1. **It is built mostly from data already collected.** ATS results, coding submissions, aptitude results and interview scores all exist and are owner-scoped. `AnalyticsService.computeOverall` already computes a rough, unweighted version, so the first iteration can start from it.
2. **It is deterministic, so it is testable and defensible.** A versioned formula with golden-fixture tests suits a capstone evaluation better than an LLM-first feature. AI is optional (narrative only).
3. **It unblocks the other features.** Its per-component weakness vector is the input to:
   - the Learning Roadmap (what to prioritise)
   - the Adaptive Interview (starting difficulty)
   - the Career Engine (fit plus gaps)
   - the Placement Officer analytics (cohort distribution)
   - Recruiter filtering (minimum readiness)
4. **It carries the least infrastructure risk.** No vectors, no new roles and no external services are needed.

**Its dependencies (all in Phase 0):**

| Dependency | Why it is needed |
|---|---|
| Flyway baseline + isolated test DB | Safe place to add the snapshot tables and run the integration tests |
| Skills taxonomy + `student_skills` | The "demonstrated skills" component, and linking weaknesses to concrete skills |
| `aptitude_attempt_answers` + question topic tags | Topic-level aptitude strengths and weaknesses instead of one aggregate. Data is only collected from the moment this ships, so it should ship first. |
| Fix D2 (`created_at`) | Activity-span and recency factors |
| Shared `ai/` client (optional for v1) | Only if the narrative explanation uses Gemini |
| Interview rubric scores | *Not* required for v1. Readiness v1 uses existing per-answer scores; rubric dimensions enrich it in Phase 5. |

---

*End of audit. No application source files, dependencies or database objects were changed. The only file created is this report.*
