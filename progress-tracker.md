AssistFlow — Project Progress Tracker
> This file tracks the current AssistFlow Customer Support & Knowledge Management Platform. Update it after each meaningful implementation or verification task. Do not mark work complete based only on files being present.
1. Project Snapshot
Item	Current details
Project	AssistFlow
Product	Customer Support & Knowledge Management Platform
Frontend	React, TypeScript, Vite, Tailwind CSS
Backend	Python, FastAPI
Database	PostgreSQL
ORM / migrations	SQLAlchemy / Alembic
Roles	`customer`, `agent`, `admin`
Current delivery	MVP source project ZIP
Deployment status	No production deployment confirmed
Last tracker review	2026-11-28
2. Current Status Summary
The AssistFlow MVP source package has been generated and delivered as a ZIP. The package contains the frontend, backend, Docker Compose setup, project documentation, and starter tests.
Important verification boundary: archive integrity and selected static checks were verified during packaging. Full Docker startup, live PostgreSQL integration, frontend production build, and the complete end-to-end test suite were not run. Therefore, this tracker does not describe the application as fully runtime-tested or production-ready.
3. Feature Progress
Status meanings:
Implemented in MVP: included in the delivered starter source; runtime behavior still requires verification.
Partially covered: starter implementation exists, but full workflow or coverage needs review.
Verification pending: must be executed in the local environment.
Not in current scope: not included in the confirmed MVP.
Area	Current status	Notes / next verification
React + Vite + Tailwind frontend	Implemented in MVP	Install dependencies and run frontend locally
FastAPI backend	Implemented in MVP	Start API and verify health and API docs
PostgreSQL + SQLAlchemy	Implemented in MVP	Start database and verify live persistence
Alembic migrations	Included in MVP	Apply migrations against a fresh local database
Customer / agent / admin roles	Implemented in MVP	Verify backend authorization for each role
Authentication	Implemented in MVP	Test registration, login, current-user, and logout/session behavior
Customer ticket creation	Implemented in MVP	Verify ticket creation and customer ownership
Customer ticket history	Implemented in MVP	Verify only the customer's own tickets are returned
Ticket replies / conversation	Implemented in MVP	Verify customer and agent message flow
Agent ticket queue	Implemented in MVP	Verify queue visibility and assignment behavior
Ticket status and priority management	Implemented in MVP	Verify permitted transitions and role restrictions
Internal agent notes	Implemented in MVP	Verify notes are excluded from customer-facing responses
Ticket attachments	Implemented in MVP	Verify file validation, private storage, and access control
In-app notifications	Implemented in MVP	Verify event creation, recipient scope, and read behavior
Public knowledge base	Implemented in MVP	Verify only public/published articles are accessible
Knowledge-base search	Implemented in MVP	Verify search results and empty states
Admin user management	Implemented in MVP	Verify role/status updates and authorization
Admin category management	Implemented in MVP	Verify create/update/list behavior
Admin knowledge-base CMS	Implemented in MVP	Verify create/edit/publish behavior
Admin dashboard analytics	Implemented in MVP	Verify counts against database records
Backend starter tests	Partially covered	Run pytest; expand workflow and permission coverage
Frontend starter tests	Partially covered	Run Vitest and review component coverage
Playwright smoke tests	Included; execution pending	Install Chromium and run E2E suite
Docker Compose PostgreSQL startup	Implemented and verified	Run `docker compose up -d postgres`; PostgreSQL 16 reached healthy and accepted SQL
Fresh database migration + seed	Verification pending	Run documented migration/seed commands
Production deployment	Not confirmed	Deployment target and production configuration remain to be completed
4. Verification Checklist
Local environment
[ ] Extract the delivered project ZIP.
[ ] Create `backend/.env` from `backend/.env.example`.
[ ] Configure a strong development JWT secret and bootstrap admin password.
[x] Confirm Docker Desktop is running.
[x] Start PostgreSQL using `docker compose up -d postgres`.
[x] Confirm backend health endpoint responds.
[x] Confirm API documentation loads at `/docs`.
[ ] Run the documented seed command.
[x] Open the frontend at `http://localhost:5173`.
Backend
[x] Install backend dependencies in a virtual environment.
[ ] Apply Alembic migrations to a fresh PostgreSQL database.
[x] Run backend health test.
[ ] Verify customer registration and login.
[ ] Verify agent and admin authentication.
[ ] Verify ticket create/list/detail flows.
[ ] Verify ticket replies and internal-note privacy.
[ ] Verify user, category, and knowledge-base administration.
[ ] Verify attachment validation and authorization.
[ ] Verify notification ownership and dashboard counts.
Frontend and end-to-end
[x] Install frontend dependencies.
[x] Run the frontend development server.
[x] Run the production build.
[ ] Run Vitest.
[ ] Install Playwright Chromium if needed.
[ ] Run Playwright smoke tests.
[ ] Test customer, agent, and admin workflows in a browser.
[ ] Test responsive layouts and error/empty states.
Security review
[ ] Confirm backend RBAC on every protected route.
[ ] Confirm customers cannot access other customers' tickets.
[ ] Confirm customers cannot read internal notes.
[ ] Confirm private attachments require authorization.
[ ] Confirm notifications are user-scoped.
[ ] Confirm secrets are not committed.
[ ] Confirm input and upload validation.
5. Suggested Next Work Sequence
Runtime verification: start Docker Compose, backend, and frontend; resolve environment or startup errors.
Database verification: apply migrations to a clean PostgreSQL database and seed the admin account.
Role workflow verification: test customer, agent, and admin journeys separately.
Privacy and authorization review: focus on ticket ownership, internal notes, attachments, notifications, and admin-only actions.
Test expansion: add backend and frontend tests for the complete ticket lifecycle and knowledge-base workflows.
Release preparation: document deployment configuration, production secrets, storage strategy, and operational checks only after the target environment is selected.
6. Known Verification Gaps
Full-stack Docker Compose runtime startup has not been confirmed; PostgreSQL-only Compose startup is verified.
Live PostgreSQL TCP and SQL query connectivity are confirmed. Schema migration and application integration remain unimplemented.
Frontend production build is confirmed.
Full pytest, Vitest, and Playwright runs have not been confirmed.
Production deployment has not been performed or verified.
Production cloud attachment storage is not part of the confirmed MVP.
7. Progress Update Log
Date	Update	Result / evidence
2026-11-28	AssistFlow MVP source package generated and delivered	ZIP archive integrity checked; selected static checks performed
2026-11-28	Project setup instructions documented	Docker Compose, backend seed, frontend, API docs, and health URLs provided
2026-11-28	Project-specific PRD, agent instructions, and progress tracker prepared	Documents describe AssistFlow only

9. Phase 0 Foundation Update
Date: 2026-11-28
Status: Completed

Phase 0 tasks completed:
- [x] Verified repository status and preserved existing staged Git work.
- [x] Verified the repository is on `master` with no existing commits.
- [x] Confirmed and reserved the monorepo directories for `backend/`, `frontend/`, `docs/`, and `progress-tracker.md`.
- [x] Added repository ignore rules for Python environments, Node.js dependencies, build/test output, real environment files, private uploads, editors, and operating-system files.
- [x] Added a redacted `backend/.env.example` containing only placeholder development configuration.
- [x] Confirmed real environment files are not present in the repository.
- [x] Verified toolchain availability: Python 3.13.15, pip 26.2.1, Node.js v24.21.0, npm 11.19.0, Docker 29.9.3, and Docker Compose v5.7.0.
- [x] Started Docker Desktop and verified the Docker engine became available.
- [x] Started a disposable `postgres:16-alpine` test container, confirmed database `assistflow_test` and user `postgres`, and stopped the container.
- [x] Verified the disposable container name was removed and did not leave a Phase 0 container behind.
- [x] Verified `backend/.env` and `backend/uploads/` are ignored, while `backend/.env.example` is trackable.
- [x] Recorded the approved 9-table database requirement, including `audit_logs`.
- [x] Recorded the approved pagination contract: `page`, `limit`, `items`, and nested `pagination` metadata.
- [x] Added the Phase 0 foundation section to `docs/04_STEP_BY_STEP_BUILD_PHASES.md`.

Files created or modified:
- `.gitignore`
- `backend/.env.example`
- `docs/04_STEP_BY_STEP_BUILD_PHASES.md`
- `progress-tracker.md`

Features implemented:
- No AssistFlow application features were implemented.
- No Phase 1 or later API, database, migration, seed, frontend, authentication, ticket, CMS, notification, or attachment behavior was implemented.

Verification commands and results:
- `git --no-pager status --short --branch`
  - Result: repository was on `master`; no commits existed; existing documentation files were already staged.
- `python --version`
  - Result: Python 3.13.15.
- `python -m pip --version`
  - Result: pip 26.2.1.
- `node --version`
  - Result: v24.21.0.
- `npm --version`
  - Result: 11.19.0.
- `docker --version`
  - Result: Docker 29.9.3.
- `docker compose version`
  - Result: Docker Compose v5.7.0.
- `docker info --format '{{.ServerVersion}}'`
  - Result: Docker Engine 29.9.3 became available.
- Disposable PostgreSQL command:
  - Started `postgres:16-alpine` as `assistflow-phase0-postgres-test` with database `assistflow_test`.
  - `pg_isready` result: `/run/postgresql:5432 - accepting connections`.
  - Query result: `assistflow_test|postgres`.
  - Container was stopped and removed by disposable `--rm` startup.
- `docker ps -a`
  - Result: no container named `assistflow-phase0-postgres-test` remained.
- `git check-ignore -v backend/.env backend/uploads/test.txt`
  - Result: both real environment files and private upload paths are ignored.
- `git check-ignore -v backend/.env.example`
  - Result: the environment example is trackable and no real environment file is present.
- Repository file scan
  - Result: no real `.env` or `*.env` files were found.

Phase 0 acceptance evidence:
- [x] Repository structure and source boundaries were confirmed.
- [x] Real secrets and private runtime artifacts are excluded from Git.
- [x] Approved runtime tools are available.
- [x] Docker and Docker Compose are available.
- [x] PostgreSQL 16 connectivity passed in a disposable test container.
- [x] Development/test isolation is defined through a separate disposable test database and private temporary runtime storage.
- [x] Existing Git work was preserved.
- [x] No unresolved conflict was silently resolved in application code or other documentation.

Remaining issues:
- `01_SYSTEM_ARCHITECTURE.md` still describes 8 database tables instead of the approved 9-table model including `audit_logs`.
- `01_SYSTEM_ARCHITECTURE.md` still differs from `03_API_AND_SECURITY_SPEC.md` on pagination parameter and response names.
- Database models, migrations, seed data, authentication, tickets, and frontend features remain pending for later phases.
- Full application feature and end-to-end test suites remain pending until their implementation phases add the required source and test configuration.

10. Phase 1 Setup Update
Date: 2026-11-28
Status: Completed

Phase 1 tasks completed:
- [x] Added PostgreSQL 16 Docker Compose service with persistent named volume and healthcheck.
- [x] Added Python virtual environment and backend dependency manifest.
- [x] Added FastAPI settings, SQLAlchemy database setup, FastAPI application, and `GET /health`.
- [x] Added a FastAPI health smoke test.
- [x] Added React + TypeScript + Vite + Tailwind frontend foundation with the approved package dependencies.
- [x] Added the initial AssistFlow Vite shell without product workflows or role pages.
- [x] Verified PostgreSQL via Docker Compose.
- [x] Verified FastAPI `/health`, `/docs`, pytest, and live server startup.
- [x] Verified the frontend production build and live Vite server.

Files created or modified:
- `docker-compose.yml`
- `backend/requirements.txt`
- `backend/app/__init__.py`
- `backend/app/config.py`
- `backend/app/database.py`
- `backend/app/main.py`
- `backend/tests/test_health.py`
- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/tailwind.config.js`
- `frontend/postcss.config.js`
- `frontend/vite.config.ts`
- `frontend/tsconfig.json`
- `frontend/tsconfig.app.json`
- `frontend/tsconfig.node.json`
- `frontend/index.html`
- `frontend/src/vite-env.d.ts`
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- `frontend/src/index.css`
- `progress-tracker.md`

Features implemented:
- PostgreSQL 16 Compose service and persistent volume.
- FastAPI application initialization and health endpoint.
- SQLAlchemy engine/session foundation.
- Environment/settings foundation.
- React/TypeScript/Vite/Tailwind application shell.

No application feature work was implemented:
- No SQLAlchemy domain models or Alembic migrations.
- No authentication or RBAC.
- No ticket, message, attachment, notification, CMS, category, or admin endpoints.
- No customer, agent, or admin product pages.

Commands and test results:
- `docker compose up -d postgres`
  - Result: PostgreSQL 16 container started.
- `docker compose ps postgres`
  - Result: `assistflow-postgres-1` reached `healthy`.
- `docker compose exec -T postgres pg_isready -U assistflow -d assistflow`
  - Result: `/run/postgresql:5432 - accepting connections`.
- `docker compose exec -T postgres psql -U assistflow -d assistflow -tAc 'SELECT current_database(), current_user;'`
  - Result: `assistflow|assistflow`.
- `backend/.venv/Scripts/python.exe -m pytest -v`
  - Result: 1 test passed; 1 deprecation warning from Starlette TestClient.
- Live FastAPI server:
  - `/health`: HTTP 200 with `{"status":"ok"}`
  - `/docs`: HTTP 200.
- `npm install`
  - Result: 160 packages installed; 0 vulnerabilities reported.
- `npm run build`
  - Result: Vite and TypeScript production build passed.
- Live Vite server:
  - `http://127.0.0.1:5173/`: HTTP 200.
- `git diff --check`
  - Result: passed.
- VS Code diagnostics for Phase 1 backend and frontend source files:
  - Result: no errors found.

Remaining issues:
- Docker Compose currently starts PostgreSQL only; application containers are reserved for a later documented full-stack validation phase.
- The `JWT_SECRET` example is a development placeholder and must be replaced with an externally supplied secret when authentication is implemented.
- Database migrations, seed data, and domain models remain for Phase 2.
- 1 Starlette TestClient deprecation warning is present in the pytest smoke test.
- Documentation reconciliation remains pending for the 8/9-table wording and pagination contract.

Pending tasks for Phase 2:
- Implement all 9 SQLAlchemy tables including `audit_logs`.
- Configure foreign keys, deletion policies, indexes, timestamps, and constraints.
- Initialize Alembic and create the initial migration.
- Implement deterministic, idempotent seed data without hardcoded default passwords.
- Add migration and database integration tests.

12. Phase 0 and Phase 1 Review Update
Date: 2026-11-28
Status: Review completed

Phase 0 review:
- [x] Repository source boundaries and monorepo layout were confirmed.
- [x] `.gitignore` protects Python environments, Node dependencies, build/test output, real environment files, private uploads, and local secrets.
- [x] `backend/.env.example` is a redacted template and no real `.env` file is present.
- [x] The toolchain is installed and available.
- [x] A disposable PostgreSQL 16 connectivity check was completed.
- [x] Existing work and Git history remain preserved.

Phase 1 review:
- [x] Docker Compose configuration validates.
- [x] PostgreSQL 16 starts, becomes healthy, accepts TCP connections, and executes a SQL query.
- [x] FastAPI starts successfully.
- [x] `GET /health` returns HTTP 200 and `{"status":"ok"}`.
- [x] `/docs` returns HTTP 200.
- [x] React + TypeScript + Vite dependencies and Tailwind configuration are present.
- [x] Vite development server returns HTTP 200.
- [x] `npm run build` passes.
- [x] Backend pytest health test passes.
- [x] The working tree is clean.

Review issues:
- [ ] Replace the hardcoded development database password fallback and JWT placeholder conventions with explicit environment-required setup before authentication work.
- [ ] Make Pydantic settings resolve `backend/.env` reliably regardless of whether FastAPI starts from the repository root or `backend/` directory.
- [ ] Add backend and frontend setup/run instructions because the root `README.md` is currently empty.
- [x] Reconcile `01_SYSTEM_ARCHITECTURE.md` 8-table wording with the approved 9-table model including `audit_logs`.
- [x] Reconcile `01_SYSTEM_ARCHITECTURE.md` pagination with `page`, `limit`, `items`, and nested `pagination`.
- [ ] Correct the "all 8 tables" wording in `02_DATABASE_SCHEMA.md`; the 9-table requirement remains the implementation target.
- [ ] Consider a backend Dockerfile and Compose backend service before the full-stack Docker acceptance check in Phase 10.

Tests executed during the review:
- `docker compose config`: passed.
- `docker compose up -d postgres`: passed.
- PostgreSQL health and SQL query: passed.
- `backend/.venv/Scripts/python.exe -m pytest -v`: 1 passed, 1 Starlette TestClient deprecation warning.
- Live `GET /health`: HTTP 200.
- Live `/docs`: HTTP 200.
- `npm run build`: passed.
- Live Vite root page: HTTP 200.
- `git diff --check`: passed; working tree clean.

Phase 2 readiness:
- The Phase 0 foundation and Phase 1 runtime skeleton are sufficient to start Phase 2.
- Phase 2 must implement all 9 tables including `audit_logs` and preserve the approved nested pagination contract for later API implementation.

13. Phase 2 Database Foundation Update
Date: 2026-12-01
Status: Completed

Phase 2 tasks completed:
- [x] Removed hardcoded database and JWT fallbacks and made the backend environment file resolve from `backend/.env`.
- [x] Removed Docker Compose database-password fallbacks and added required root Compose variables.
- [x] Added root setup instructions and reconciled 9-table and nested pagination documentation.
- [x] Implemented all nine SQLAlchemy 2.0 models, foreign keys, constraints, indexes, timestamps, relationships, and deletion policies.
- [x] Configured Alembic and added `0001_initial_schema`.
- [x] Added deterministic, idempotent seed data for bootstrap users, categories, and published articles.
- [x] Added PostgreSQL integration tests for migration tables, unique constraints, deletion policies, audit cascade behavior, attachment message cleanup, and seed idempotency.

Verification commands and results:
- `docker compose config` with disposable Compose variables: passed.
- FastAPI health test: 1 passed.
- Disposable PostgreSQL migration:
  - `alembic upgrade head`: passed.
  - `alembic downgrade base`: passed.
  - `alembic upgrade head`: passed after downgrade.
- Seed verification: ran twice against disposable PostgreSQL; result was 3 users, 4 categories, and 4 published articles.
- `pytest -v tests/test_health.py tests/test_phase2_database.py` against disposable PostgreSQL:
  - 8 passed.
  - 1 Starlette TestClient deprecation warning remains.

Remaining work:
- Authentication and RBAC begin in Phase 3 only after explicit approval.
- Vitest, Playwright, frontend product pages, and full Docker application startup remain later-phase work.
- Existing full-stack Docker Compose startup configuration remains incomplete because no backend/frontend services are implemented in Phase 2.

14. Phase 3 Authentication and RBAC Update
Date: 2026-12-01
Status: Implemented and verified

Phase 3 tasks completed:
- [x] Implemented bcrypt cost-12 password hashing and HS256 JWT creation/validation with 60-minute expiry.
- [x] Implemented active-account and authoritative-database-role JWT request enforcement.
- [x] Implemented role guards for agent/admin authorization.
- [x] Implemented Redis-backed sliding-window login rate limiting with an in-memory fallback.
- [x] Implemented `/api/v1/auth/register`, `/api/v1/auth/login`, and `/api/v1/auth/me`.
- [x] Implemented centralized standardized HTTP and Pydantic validation error responses.
- [x] Added authentication unit/API tests for registration, login, JWT, account deactivation, RBAC, and rate limiting.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase2_database.py` against disposable PostgreSQL 16:
  - 17 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Docker Compose PostgreSQL and Redis containers reached healthy/running state before local credential mismatch review.
- Disposable Phase 3 PostgreSQL and Redis test services were used for verification.

Remaining work:
- The existing local PostgreSQL development volume still has credentials that differ from `backend/.env`; do not reset it silently. Obtain matching credentials or update the environment through an explicit approved setup step.
- The existing `backend/.env` currently points to local PostgreSQL, not Neon. Configure a Neon `DATABASE_URL` only for deployment/explicit environment setup.
- Customer tickets, agent queues, uploads, CMS, notifications, admin management, and frontend workflows remain future phases.

15. Phase 4 Customer Ticket Management Update
Date: 2026-12-01
Status: Implemented and verified

Phase 4 tasks completed:
- [x] Added active-category public listing.
- [x] Added customer ticket creation with active category validation and server-generated `SUP-` ticket codes.
- [x] Added initial `ticket_status_history` creation in the same transaction as ticket creation.
- [x] Added customer-owned ticket pagination, filtering, and detail retrieval.
- [x] Added customer, agent, and admin ticket detail/history access with strict customer ownership.
- [x] Added customer-visible public replies and agent/admin internal-note support.
- [x] Added customer internal-note redaction and customer rejection of internal-note creation.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase4_tickets.py` against disposable PostgreSQL 16:
  - 15 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Verified public active-category listing.
- Verified ticket creation and initial status history.
- Verified inactive-category rejection.
- Verified customer ownership boundaries and cross-customer detail rejection.
- Verified public replies and internal-note privacy.

Remaining work:
- Agent queue and ticket management remain Phase 5.
- Notification triggers and ticket message notification rules remain later phases.
- Ticket attachments remain Phase 6.

16. Phase 5 Agent Queue and Ticket Management Update
Date: 2026-12-01
Status: Implemented and verified

Phase 5 tasks completed:
- [x] Added agent/admin queue listing with status, priority, category, assignment, keyword, page, and limit filters.
- [x] Added agent/admin ticket detail retrieval.
- [x] Added assignment and reassignment with `audit_logs` records.
- [x] Added status and priority updates.
- [x] Added documented five-state transition validation.
- [x] Added `ticket_status_history` rows for valid status changes.
- [x] Kept internal-note creation and visibility restricted to authorized staff through the existing ticket message route.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase4_tickets.py tests/test_phase5_agent.py` against disposable PostgreSQL 16:
  - 20 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Verified customer denial on the agent queue.
- Verified queue search and priority filtering.
- Verified assignment audit records and status history.
- Verified invalid transition rejection.
- Verified open, pending, resolved, closed, and reopening lifecycle behavior.

Remaining work:
- Assignment notification emission remains Phase 8.
- Ticket attachments remain Phase 6.
- Knowledge Base CMS remains later implementation work.
- Notification read/unread APIs remain Phase 8.

17. Phase 6 Secure Attachments Update
Date: 2026-12-01
Status: Implemented and verified

Phase 6 tasks completed:
- [x] Added `python-multipart` multipart upload support.
- [x] Added extension, declared-MIME, size, empty-file, and binary magic/signature validation.
- [x] Added filename sanitization and header-injection protection.
- [x] Added UUID stored filenames under private ticket directories.
- [x] Added attachment metadata persistence and ticket/message relationship validation.
- [x] Added owner, agent, and admin protected attachment downloads.
- [x] Added safe path resolution, attachment rollback cleanup, and download security headers.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase4_tickets.py tests/test_phase5_agent.py tests/test_phase6_attachments.py` against disposable PostgreSQL 16:
  - 24 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Verified valid PDF and sanitized filename behavior.
- Verified empty, spoofed, and oversized file rejection.
- Verified owner download, cross-customer denial, and `nosniff` download headers.

Remaining work:
- DOCX ZIP/XML and additional upload-format edge cases can receive more dedicated tests in final QA.
- Knowledge Base/CMS remains Phase 7.
- Notifications and admin management remain Phase 8.

18. Phase 7 Knowledge Base and CMS Update
Date: 2026-12-01
Status: Implemented and verified

Phase 7 tasks completed:
- [x] Added public Knowledge Base article listing and search.
- [x] Added public category filtering and published-only article detail lookup.
- [x] Added admin-only CMS article listing.
- [x] Added admin CMS create, update, publish, unpublish, and delete operations.
- [x] Added `published_at` lifecycle behavior for draft/publish/unpublish transitions.
- [x] Added slug format validation and duplicate-slug conflict handling.
- [x] Added customer denial for CMS mutations.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase4_tickets.py tests/test_phase5_agent.py tests/test_phase6_attachments.py tests/test_phase7_cms.py` against disposable PostgreSQL 16:
  - 29 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Verified public draft invisibility and published-only detail lookup.
- Verified public keyword/category search.
- Verified CMS RBAC and publish lifecycle timestamps.
- Verified duplicate slug and slug validation.

Remaining work:
- Notifications and admin management remain Phase 8.
- Frontend integration remains Phase 9.
- Full Docker startup and final E2E verification remain later work.

19. Phase 8 Notifications and Admin Management Update
Date: 2026-12-01
Status: Implemented and verified

Phase 8 tasks completed:
- [x] Added notification listing, unread counts, mark-one-read, and mark-all-read APIs.
- [x] Added assignment, status-change, and public-reply notification emission.
- [x] Added internal-note notification suppression.
- [x] Added notification ownership enforcement.
- [x] Added admin category list/create/update operations.
- [x] Added admin user list, role update, and active-status update operations.
- [x] Added self-modification, last-admin, and active-assigned-ticket guardrails.

Verification commands and results:
- Alembic `upgrade head` against disposable PostgreSQL 16: passed.
- `pytest -v tests/test_auth.py tests/test_phase4_tickets.py tests/test_phase5_agent.py tests/test_phase6_attachments.py tests/test_phase7_cms.py tests/test_phase8_admin_notifications.py` against disposable PostgreSQL 16:
  - 34 passed.
  - 1 Starlette TestClient deprecation warning remains.
- Verified notification ownership/read behavior.
- Verified assignment, status, and public-reply notifications.
- Verified internal-note notification suppression.
- Verified category management and public inactive-category filtering.
- Verified self, last-admin, and active-assignment guardrails.

Remaining work:
- Frontend integration remains Phase 9.

20. Phase 9 Frontend Integration Update
Date: 2026-12-01
Status: Implemented and verified

Phase 9 tasks completed:
- [x] Added Axios API client and JWT token interceptor.
- [x] Added authentication context for login, registration, current-user, and logout.
- [x] Added role-protected React routes and role-specific navigation shells.
- [x] Added public Knowledge Base and article detail pages.
- [x] Added customer dashboard, ticket list/create/detail, reply, and notifications views.
- [x] Added agent dashboard, queue, and ticket detail/control views.
- [x] Added admin dashboard, users, categories, and CMS article views.
- [x] Applied the Navy, Teal, and Soft Cloud design-system palette and responsive layouts.

Verification commands and results:
- `npm install`: dependencies installed; npm reported 3 vulnerabilities in existing dependency resolution.
- `npm run build`: passed; TypeScript and Vite production build completed.
- `npm test`: 1 Vitest test passed.
- Live Vite server: `http://127.0.0.1:5173/` returned HTTP 200.
- Vite development server was stopped after the smoke check.

Remaining work:
- Browser-level role journey testing and Playwright remain Phase 10.
- Live frontend-to-backend integration should be rerun after the database/deployment URL is configured.
- npm dependency vulnerabilities should be reviewed before release preparation.
- Full Docker startup and Playwright verification remain Phase 10.
- Neon deployment configuration remains pending explicit connection details.

21. Phase 9 Review Improvements Update
Date: 2026-12-01
Status: Partially improved and verified

Verified Phase 9 improvements:
- [x] Upgraded Vitest from 3.2.7 to 4.1.12; no npm vulnerabilities remain.
- [x] Added safe Knowledge Base Markdown rendering with `react-markdown` and `rehype-sanitize`.
- [x] Added Axios 401 stale-token cleanup and login redirection.
- [x] Added customer and agent ticket pagination/filter controls using backend `page`, `limit`, and filter contracts.
- [x] Added category editing and CMS article editing/publishing/deletion controls using existing APIs.
- [x] Added confirmation dialogs and success/error feedback for category/CMS mutations.
- [x] Added accurate dashboard totals using paginated count metadata and separate count requests.
- [x] Added agent assignment/reassignment controls through the existing agent ticket PATCH API.
- [x] Added customer and agent attachment upload/download UI using existing attachment endpoints.
- [x] Removed the decorative topbar search control.

Verification commands and results:
- `npm audit`: 0 vulnerabilities.
- `npm test`: 1 test passed with Vitest 4.1.12.
- `npm run build`: passed.
- Live Vite server: `http://127.0.0.1:5173/` returned HTTP 200.
- `git diff --check`: passed.

Remaining review gaps:
- The backend ticket detail response does not return existing attachment metadata, so existing attachments cannot be listed or downloaded after reload through the current API.
- The backend has no agent-only active-agent listing endpoint for assignment UX; the UI uses the agent/admin user ID and the "Assign to me" action.
- Dashboard aggregate operations are implemented by separate paginated count requests because no dedicated aggregate dashboard endpoint exists.
- Browser-level Playwright workflows and visual screenshots remain Phase 10.

22. Phase 9 Final Closure Update
Date: 2026-12-01
Status: Implemented and verified

Verified closure work:
- [x] Added `GET /api/v1/tickets/{ticket_id}/attachments` with ticket ownership and staff authorization.
- [x] Added active-agent listing at `GET /api/v1/agent/agents/active`.
- [x] Added customer, agent, and admin dashboard aggregate endpoints.
- [x] Added assigned-agent name metadata to ticket detail responses.
- [x] Updated customer and agent detail pages to load existing attachments after refresh.
- [x] Updated agent assignment UI to use an active-agent dropdown and "Assign to me".
- [x] Updated role-aware notification navigation and read-state handling.
- [x] Updated customer, agent, and admin dashboards to use aggregate endpoints.
- [x] Removed SQLite/test database fallback usage; tests require PostgreSQL `TEST_DATABASE_URL`.
- [x] Added PostgreSQL closure tests for attachment listing/download, active-agent listing/assignment, and dashboard counts.

Verification commands and results:
- PostgreSQL 16 migration `alembic upgrade head`: passed.
- Backend pytest suite: 46 passed, 1 Starlette TestClient deprecation warning.
- Frontend `npm test`: 1 passed.
- Frontend `npm run build`: passed; one 500 kB chunk-size warning remains.
- `npm audit`: 0 vulnerabilities.
- `git diff --check`: passed.
- Live Vite server: HTTP 200.

Remaining work:
- Browser-level Playwright role journeys and visual viewport screenshots remain Phase 10.
- Live database deployment URL configuration remains an explicit environment setup.
- No schema migration was required for the closure endpoints.

23. Phase 10 Final Testing and Closure Update
Date: 2026-12-01
Status: Implemented and verified

Phase 10 tasks completed:
- [x] Configured Playwright with desktop, mobile, tablet, laptop, and wide-desktop projects.
- [x] Added public knowledge base and login navigation tests.
- [x] Added customer, agent, and admin login/RBAC tests.
- [x] Added desktop customer ticket, reply, attachment upload/download coverage.
- [x] Added desktop agent queue, assignment, status, public reply, and internal-note workflow coverage.
- [x] Added desktop admin category and CMS article workflow coverage.
- [x] Added horizontal-overflow checks at all required viewport sizes.
- [x] Fixed password control labels and mobile public Sign-in visibility.
- [x] Fixed accessible form labels for ticket and admin CMS/category workflows.
- [x] Updated Vitest to exclude Playwright specs from unit-test discovery.
- [x] Updated README and E2E testing documentation.

Verification commands and results:
- PostgreSQL migration `alembic upgrade head`: passed.
- PostgreSQL pytest: 46 passed, 1 Starlette TestClient deprecation warning.
- Vitest `npm test`: 1 passed.
- Playwright `npx playwright test`: 33 passed, 12 intentionally skipped non-desktop mutation projects, 0 failures.
- Playwright desktop mutation workflow: 9 passed.
- `npm audit`: 0 vulnerabilities.
- `npm run build`: passed; 500 kB bundle-size warning remains.
- `git diff --check`: passed.

Remaining limitations:
- Playwright screenshots and traces are generated only for failures unless Playwright configuration is expanded.
- Live Neon or production deployment configuration remains outside current verified scope.
- The main frontend bundle exceeds 500 kB and route-level code splitting is a recommended optimization follow-up.
- No production deployment or uptime verification was performed.

24. Phase 10 Final Testing and Closure Update
Date: 2026-12-01
Status: Implemented and verified

Phase 10 tasks completed:
- [x] Configured Playwright and Chromium with five viewport projects.
- [x] Added public, login, registration, RBAC, customer, agent, admin, and responsive smoke/workflow specs.
- [x] Created a dedicated isolated PostgreSQL test database and test-only role accounts.
- [x] Verified PostgreSQL migrations and 46 backend pytest tests.
- [x] Fixed test fixture database leakage and isolated test cleanup.
- [x] Fixed password input and form-label accessibility issues found by Playwright.
- [x] Fixed mobile public Sign-in visibility.
- [x] Narrowed Vitest discovery to frontend unit tests.
- [x] Removed temporary Phase 10 uploads and Playwright failure artifacts.
- [x] Updated README and E2E documentation commands.

Final verification results:
- Backend PostgreSQL pytest: 46 passed.
- Frontend Vitest: 1 passed.
- Playwright: 33 passed, 12 intentionally skipped mutation duplicates across non-desktop projects, 0 failures.
- Desktop mutation workflow: 9 passed.
- `npm audit`: 0 vulnerabilities.
- `npm run build`: passed with a 500 kB bundle-size warning.
- `git diff --check`: passed.
- Development PostgreSQL database was not reset or deleted.

Remaining Phase 10 limitations:
- Route-level code splitting can reduce the 500 kB bundle warning.
- Live Neon/deployment configuration remains pending external credentials.
- Full production deployment and uptime verification were not performed.

25. PostgreSQL Configuration and Authentication Diagnosis
Date: 2026-12-01
Status: Code changes verified; development database credential mismatch remains unresolved

Findings:
- FastAPI and Alembic both load `Settings` from the absolute `backend/.env` path; no separate URL loader was found.
- The configured URL uses PostgreSQL with psycopg. A TCP query and `alembic current` both reproduced PostgreSQL password authentication failure.
- The root Compose password and backend URL password match, while the running container environment differs. PostgreSQL logs report that the existing data directory skipped initialization; changing Compose environment values does not rotate a role password in an existing volume.
- The login route's database `OperationalError` had no handler, explaining its generic HTTP 500 while `/health` continued to respond.

Changes and verification:
- Added PostgreSQL/psycopg URL validation and URL-encoded password parsing; Alembic now constructs its engine directly from the shared settings URL.
- Added a sanitized HTTP 503 handler for database operational failures and a regression test that verifies credentials/details are not returned or logged.
- Pytest now generates an ephemeral JWT secret and rejects a missing, non-PostgreSQL, or development-database `TEST_DATABASE_URL` before cleanup can run.
- Corrected Attachment model metadata to match the initial migration's PostgreSQL `ON DELETE SET NULL (message_id)` behavior.
- Updated README and E2E setup notes with the password/volume caveat, shared migration URL behavior, isolated test commands, connectivity checks, and role login checks.
- Against a disposable PostgreSQL 16 container without a persistent volume: initial migration passed; `alembic check` reported no new upgrade operations; backend pytest passed (49 passed, one existing Starlette TestClient deprecation warning); the test-database guard rejected the development target before test collection.
- `python -m compileall -q app alembic tests`, backend imports from repository root, and `git diff --check` passed.
- No development data, database credentials, Docker volumes, or migrations were altered.

Remaining issue:
- Development API and Alembic connections remain blocked until the live PostgreSQL role password and the configured environment values are aligned by an authorized database administrator. No credential rotation or volume reset was performed.

26. Complete Full-Stack Audit and Implementation Update
Date: 2026-12-01
Status: Implemented and verified

Audit findings addressed:
- Common login, role redirects, protected routes, persistent sessions, and 401 handling were verified and hardened.
- Knowledge Base remains public and no unrelated 401/session cleanup is triggered outside protected workspaces.
- Logout now uses a confirmation dialog and browser navigation replaces the login history entry.
- Active categories load in the customer ticket form with loading, empty, and error feedback.
- Customer ticket details now show category, assignee, timestamps, reply controls, persisted attachments, and tracking history.
- Agent dashboard counts are now scoped to the logged-in agent; admin and agent dashboards expose accurate aggregate fields.

## Role Routing and Ticket Categories
Date: 2026-12-01
Status: Code changes verified; development database bootstrap remains outstanding

Findings and changes:
- Read-only inspection of the development PostgreSQL database found two active customer accounts, no active agent/admin accounts, and no ticket-category rows. This explains customer-role navigation and the empty customer category list; no development records were modified.
- Protected routes, login role mapping, and backend `/api/v1/auth/me` use the authenticated user's database role. Added a session-version guard so a late `/auth/me` response cannot overwrite a role established by a newer login.
- Added agent-only queue filtering for tickets assigned to the current user, exposed as `assigned_to_me=true`, and added the “My Assigned Tickets” navigation item. The API contract is documented.
- Added category loading/error/empty states, retry controls, duplicate-submit protection, and mutation feedback to the admin category page and customer ticket form.
- Expanded authentication, assignment filtering, and category authorization/create/deactivate/reactivate regression tests. Updated seed idempotency verification to compare consecutive seed counts rather than assuming a fixed article total.

Verification:
- Backend full suite on a disposable local PostgreSQL 16 test database: 53 passed; two existing Starlette/AnyIO deprecation warnings.
- Frontend Vitest: 1 passed.
- Frontend production build: passed; Vite reports the existing main JavaScript chunk exceeds 500 kB.
- Focused desktop Playwright role/category flows with mocked API responses: 4 passed.
- `git diff --check`: passed.

Remaining:
- The development database has no admin/agent accounts or ticket categories. The environment-driven seed routine can upsert matching account email addresses (including roles/password hashes), so it was not run against existing development data. Verify bootstrap account addresses and resolve the previously documented development DATABASE_URL authentication issue before provisioning those records.
- Playwright workflows against live development accounts were not run; the current database does not contain the required admin/agent/category data.
- Admin dashboard now includes customer, category, ticket status, and recent activity totals.
- Agent assignment, public replies, internal notes, status/priority changes, attachments, and notification navigation remain integrated with existing APIs.
- Ticket creation now records customer ticket-created notifications and category names/history attribution in API responses.
- Duplicate reply/upload operations now use busy state guards.

Files changed:
- Frontend: API interceptor, auth context, app shell, protected navigation, login/registration, public KB, customer/agent/admin pages, shared types, and CSS.
- Backend: dashboard aggregates, category validation, ticket schemas/models, ticket creation notifications, and tests.
- Documentation: full-stack audit work recorded in this tracker.

Verification:
- PostgreSQL 16: isolated disposable test database migration and `alembic check` reported no new upgrade operations.
- Backend pytest: 49 passed, 1 existing Starlette TestClient deprecation warning.
- Frontend Vitest: 1 passed.
- Frontend production build: passed; existing JavaScript chunk warning remains at approximately 505 kB.
- npm audit: 0 vulnerabilities.
- Desktop Playwright: 9 passed against an isolated PostgreSQL test database.
- Multi-viewport Playwright smoke/RBAC/overflow: 30 passed across mobile, tablet, laptop, desktop, and wide desktop.
- `git diff --check`: passed.
- Development PostgreSQL container remained healthy and was not reset, truncated, or migrated backward.
- Isolated browser-test database, backend/frontend processes, test uploads, and Playwright failure artifacts were removed/stopped.

Remaining work:
- The full registration submission workflow was not browser-tested against the disposable database.
- Detailed notification, invalid-input, network-failure, and direct unauthorized-attachment browser cases are not comprehensively covered by Playwright.
- Route-level frontend code splitting remains an optimization opportunity for the chunk-size warning.
- Production/Neon deployment and production credential verification remain outside current scope.

11. Update Rules
When updating this file:
Record only work that was actually completed.
Distinguish implementation from runtime verification.
Include the command or evidence used to verify a task.
Move a checklist item to complete only after it passes.
Add blockers and their resolution.
Keep the latest progress entry at the bottom of the log.
Do not add features from unrelated projects.

27. Self-Service Knowledge Base Update
Date: 2026-12-01
Status: Implemented and verified; optional article feedback remains unsupported

Completed:
- [x] Expanded the existing public Knowledge Base with prominent title/content search, published article categories, curated popular guides, recently updated articles, pagination, and clear loading, empty, retry, and error states.
- [x] Added public `GET /api/v1/kb/categories`, which returns distinct categories from published Knowledge Base articles only and does not use ticket categories.
- [x] Added full published article reading with sanitized Markdown, summary/update details, and related articles from the same Knowledge Base category.
- [x] Preserved authenticated customer, agent, and admin sessions while navigating public Knowledge Base routes.
- [x] Expanded admin article creation and editing to include title, slug, Knowledge Base category, summary, meta description, Markdown content, and publication state; article timestamps are visible.
- [x] Added server-side admin search/category/publication filters, publication feedback, loading/empty/error states, and confirmed deletion.
- [x] Added the seven requested sample help articles without overwriting existing article slugs or introducing duplicates.
- [x] Clarified in seeded password-reset guidance that the current MVP has no self-service reset flow.
- [x] Documented the admin CMS category filter and updated Knowledge Base E2E scenarios.
- [x] Added regression coverage for content-only search, case-insensitive category filtering, CMS category filtering, and idempotent non-overwriting seed behavior.

Files changed for this update:
- `frontend/src/pages/PublicPages.tsx`
- `frontend/src/pages/AdminPages.tsx`
- `frontend/src/index.css`
- `frontend/e2e/role-flows.spec.ts`
- `backend/app/routers/cms.py`
- `backend/seed.py`
- `backend/tests/test_phase7_cms.py`
- `docs/03_API_AND_SECURITY_SPEC.md`
- `docs/05_E2E_TESTING_AND_SUBMISSION.md`
- `progress-tracker.md`

Database and security:
- No schema change or Alembic migration was required.
- Public article routes continue to return published articles only; admin CMS operations remain admin-authorized.
- Seed changes are additive and leave existing records with matching slugs unchanged.
- Tests and browser workflows used disposable PostgreSQL databases; the development database on port 5433 was not used for test mutations.

Verification:
- PostgreSQL CMS tests: `pytest -v tests/test_phase7_cms.py` against disposable PostgreSQL — 7 passed; one existing Starlette TestClient deprecation warning.
- Desktop browser workflows: public search/category/article navigation, customer/agent/admin session navigation, and admin create/edit/publish/unpublish/delete — 5 passed.
- Responsive browser checks: `/kb`, article detail, and `/admin/cms` at mobile, tablet, laptop, desktop, and wide desktop — 5 passed, no horizontal overflow.
- Frontend unit tests: `npm test` — 1 passed.
- Production build: `npm run build` — passed; existing 500 kB chunk-size warning remains (main bundle 515.17 kB).
- Dependency audit: `npm audit` — 0 vulnerabilities.
- `git diff --check` — passed.

Remaining limitations:
- Helpful/not-helpful voting was not added because no existing API or persistence model supports it; adding durable, abuse-resistant feedback would require a separately approved schema/API change.
- “Popular articles” is an editorially curated list, not usage analytics; the existing schema does not record article views.
- The complete backend and Playwright suites were not run for this focused Knowledge Base change; only the CMS backend tests and targeted browser flows above were verified.