04. Step-by-Step Development Phases (11-Phase Blueprint)

# Phase 0 – Project Foundation and Development Environment Setup

## 1. Phase Objective

Establish a verified, reproducible development baseline before application feature work begins.

Phase 0 prepares the repository, approved technology choices, local and test environment conventions, secret-handling rules, folder structure, and implementation boundaries so Phase 1 can initialize the application without making undocumented technical decisions.

Phase 0 must not implement AssistFlow features or create domain behavior. It also must not replace the requirements assigned to later phases.

## 2. Scope and Requirements

Phase 0 is in scope for:

- Confirming the repository root, source-of-truth documents, approved stack, and project boundaries.
- Establishing the monorepo folder structure and baseline repository exclusions.
- Recording approved runtime, package-manager, database, and test-tool expectations.
- Defining development and test environment names, ports, service names, and configuration keys.
- Preparing secret-handling and environment-variable conventions.
- Establishing baseline validation commands and acceptance evidence.
- Identifying unresolved conflicts or decisions that must be resolved before the dependent implementation begins.

Phase 0 is not in scope for:

- SQLAlchemy domain models or Alembic migrations.
- Database seeding.
- FastAPI authentication, authorization, ticket, notification, CMS, or attachment endpoints.
- React pages, role navigation, components, or API integration.
- Customer, agent, or admin workflows.
- Vitest, Playwright, or pytest feature test suites.
- Production deployment configuration.

## 3. Detailed Implementation Tasks

### 3.1 Repository and source-of-truth baseline

- Confirm that the repository root represents the AssistFlow monorepo.
- Preserve `AGENTS.md`, `prd.md`, `progress-tracker.md`, and `docs/` as project sources of truth.
- Confirm that all implementation work remains within the AssistFlow support-ticket and knowledge-base scope.
- Verify that no inspection, field-work, generic task, or out-of-scope integration is introduced.
- Review the existing Git status before changes and do not overwrite unrelated work.

### 3.2 Folder structure

- Verify or prepare the following root structure:

```text
assistflow/
├── docs/
├── backend/
│   ├── app/
│   └── tests/
├── frontend/
│   ├── src/
│   └── e2e/
├── docker-compose.yml
├── .gitignore
└── progress-tracker.md
```

- Reserve `backend/app/` for the FastAPI application and `backend/tests/` for pytest coverage.
- Reserve `frontend/src/` for React implementation and `frontend/e2e/` for Playwright specifications.
- Do not create placeholder product pages or domain modules in Phase 0.

### 3.3 Baseline repository protection

- Add or verify `.gitignore` exclusions for:
  - Python virtual environments and bytecode.
  - Python and frontend test/build caches.
  - Node.js dependencies.
  - Real `.env` files and local secrets.
  - Backend upload artifacts and temporary test uploads.
- Verify that no credentials, JWT secrets, bootstrap passwords, or uploaded files are committed.

### 3.4 Development toolchain baseline

- Use the approved frontend stack: React, TypeScript, Vite, and Tailwind CSS.
- Use the approved backend stack: Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, and Alembic.
- Use PostgreSQL 16 for local development.
- Use Docker Compose for local orchestration.
- Prepare for pytest, Vitest, and Playwright as separate verification layers.
- Record the selected Python, Node.js, npm, Docker, and Docker Compose versions or minimum supported versions in the setup instructions before dependency installation.

### 3.5 Environment and configuration design

- Define one development database configuration and one isolated test database configuration.
- Keep development and test databases separate.
- Define environment-variable names consistently with the approved documents:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `UPLOAD_DIR`
  - `MAX_UPLOAD_BYTES`
  - CORS/trusted frontend origin configuration
- Prepare a redacted `backend/.env.example` contract for Phase 1, with safe placeholders only.
- Do not use real credentials or hardcoded bootstrap passwords in source control.
- Document that `MAX_UPLOAD_BYTES` is `10485760` and the private upload directory is outside public static serving.

### 3.6 PostgreSQL and Docker preparation

Phase 0 prepares the configuration contract; Phase 1 creates and verifies the container configuration.

- Use PostgreSQL 16.
- Reserve service names and ports in the Compose design without inventing an alternate stack.
- Define a persistent named volume for PostgreSQL data.
- Require a database healthcheck before the backend reports itself ready.
- Define separate development and test database names or equivalent isolated test configuration.
- Require backend and test processes to connect through `DATABASE_URL`, not hardcoded connection settings.
- Exclude real environment files and persistent database data from Git.
- Keep private upload storage outside public frontend/static routes.

### 3.7 Initial testing and verification preparation

- Define disposable local verification commands and dedicated test data.
- Prepare pytest configuration locations for a test database and temporary upload directory.
- Prepare frontend unit-test configuration for Vitest.
- Prepare the Playwright configuration location for later end-to-end tests.
- Verify that migration reversibility and destructive database cleanup will run only against disposable test data.
- Prepare to verify `/health`, `/docs`, frontend startup, database TCP connectivity, and container startup in Phase 1.

## 4. Expected Folder Structure

At the end of Phase 0 implementation, the repository should contain a confirmed or documented monorepo structure with protected repository boundaries. It should not contain a database schema or application feature implementation.

The approved source layout is described in `01_SYSTEM_ARCHITECTURE.md`, and the implementation phases must use that layout unless a naming conflict is resolved through documentation.

## 5. Frontend Setup Requirements

Phase 0 must prepare the following without building product pages:

- React + TypeScript + Vite selection.
- Tailwind CSS selection.
- npm lockfile workflow.
- Reserved `frontend/src/` and `frontend/e2e/` locations.
- Node.js dependency and build conventions.
- Future protected/public route separation and role-aware navigation expectations.
- Final UI theme values from `06_UI_DESIGN_SYSTEM_AND_THEME.md`, not implementation of those pages.
- A decision that frontend unit tests use Vitest and browser tests use Playwright.

## 6. Backend Setup Requirements

Phase 0 must prepare the following without creating API features:

- Python virtual-environment workflow.
- FastAPI/Pydantic v2/SQLAlchemy/Alembic dependency layout.
- Reserved `backend/app/`, `backend/alembic/`, `backend/tests/`, and `backend/uploads/` locations.
- Environment-loading, CORS, JWT, database-session, upload, and test-configuration conventions.
- A private upload-storage convention outside public static serving.
- A requirement to use the standardized API error envelope in all later routes.

## 7. PostgreSQL and Docker Configuration Requirements

The Phase 0 baseline must define, but must not implement in later phases except as assigned, the following:

- PostgreSQL 16 in Docker Compose.
- A named persistent data volume.
- A database healthcheck.
- Explicit development and test database separation.
- Environment-driven database credentials and URLs.
- Backend startup after PostgreSQL is healthy.
- Frontend/backend ports that can be used by local development and documented test commands.
- Private local attachment storage with no public static route.

## 8. Environment Configuration Requirements

- Real `.env` files must be excluded from Git.
- `.env.example` may contain variable names and safe non-secret placeholders only.
- `JWT_SECRET` must be externally supplied and must not have a production secret committed.
- Bootstrap admin credentials must be supplied through environment variables or a one-time bootstrap process.
- Upload limits must be environment-driven.
- CORS origins must be explicit and not use unrestricted production wildcard settings.
- Test environments must use isolated credentials, database data, and temporary upload storage.

## 9. Initial Testing and Verification Requirements

No feature tests belong in Phase 0. Baseline verification may include only:

- Repository structure and secret-exclusion verification.
- Toolchain availability checks.
- Docker Engine and Compose availability.
- A disposable PostgreSQL container connection check.
- Confirmation that the documented ports are available.
- Confirmation that the test database and temporary upload directory are isolated.
- Git status review for accidental secrets or generated files.

Later phases add and execute:

- `/health` and FastAPI documentation checks in Phase 1.
- Database and migration checks in Phase 2.
- Authentication, tickets, queues, uploads, CMS, notifications, and admin tests in Phases 3–8.
- Component and responsive tests in Phase 9.
- Full pytest and Playwright verification in Phase 10.

## 10. Deliverables

At Phase 0 completion, the repository should have only the foundation deliverables required for Phase 1:

- Confirmed monorepo structure.
- Repository ignore/protection rules.
- Documented runtime and toolchain baseline.
- Environment-variable and secret-handling convention.
- Development/test database separation plan.
- PostgreSQL 16 and Docker Compose configuration contract.
- Private upload-storage configuration contract.
- Test-environment isolation plan.
- Any unresolved conflicts identified for approval before implementation.

No domain schema, migration, API route, frontend page, or product workflow is a Phase 0 deliverable.

## 11. Acceptance Criteria

Phase 0 is complete only when all of the following are verified:

- [ ] The repository structure matches the approved monorepo layout.
- [ ] No real `.env`, credential, secret, upload, or generated runtime artifact is tracked or staged.
- [ ] Approved runtime/toolchain choices are documented and available.
- [ ] Docker and Docker Compose can start a disposable PostgreSQL 16 container.
- [ ] Development and test database locations are separate and isolated.
- [ ] Environment-variable names and private upload settings are defined in redacted configuration documentation.
- [ ] Git baseline/status is understood and unrelated work has not been overwritten.
- [ ] Unresolved documentation conflicts are reported without silently choosing a conflicting requirement.
- [ ] The repository is ready for Phase 1 without implementing authentication or domain features.

## 12. Dependencies and Completion Conditions

Phase 0 depends on approved project documentation and access to the local development tools. It has no application dependencies.

Phase 0 must be complete before Phase 1 creates runtime containers, dependencies, or application skeleton files.

Phase 0 does not satisfy the PostgreSQL-backed health check, FastAPI backend skeleton, or Vite frontend skeleton requirements of Phase 1. Those remain Phase 1 deliverables.

### Connection to later phases

| Phase | Dependency on Phase 0 |
|---|---|
| Phase 1 | Uses the approved folder structure, environment contract, Docker baseline, toolchain choices, and secret rules. |
| Phase 2 | Uses the confirmed PostgreSQL environment and later receives SQLAlchemy/Alembic schema implementation. |
| Phase 3 | Uses the backend structure and environment conventions for auth and RBAC. |
| Phase 4 | Uses the backend route/service structure for customer tickets. |
| Phase 5 | Uses the backend and database foundation for queue and ticket management. |
| Phase 6 | Uses the private upload and test-storage conventions. |
| Phase 7 | Uses the approved CMS/backend structure. |
| Phase 8 | Uses the notification/admin structure and test isolation. |
| Phase 9 | Uses the frontend structure, toolchain, UI source of truth, and role boundaries. |
| Phase 10 | Uses the complete environment and test configuration for final verification and submission evidence. |

## 13. Known Documentation Conflicts and Decisions Requiring Approval

- The architecture overview describes the database as containing 8 normalized tables, while the database and API specifications require 9 tables because `audit_logs` is included. Phase 2 must implement the 9-table set required by `02_DATABASE_SCHEMA.md`, `03_API_AND_SECURITY_SPEC.md`, and this phase plan unless the architecture document is corrected separately.
- Pagination is described inconsistently: `01_SYSTEM_ARCHITECTURE.md` uses `page_size` and `items/total/page/page_size/total_pages`, while `03_API_AND_SECURITY_SPEC.md` uses `limit` and an envelope containing `pagination.page`, `pagination.limit`, `pagination.total`, and `pagination.total_pages`. The detailed API contract should be confirmed before later endpoint implementation.
- The current repository contains documentation only; no application code, dependency manifests, Docker Compose file, or test configuration exists yet.

Phase 0 must report these conflicts. It must not silently change requirements in code or other documents.

---

Phase 1: Project Setup, Docker and PostgreSQL
Prerequisite: Phase 0 must be complete.
Objective: Initialize the monorepo, containerize PostgreSQL, and bootstrap the FastAPI and React + Vite + Tailwind CSS skeletons.
Tasks:
Use the Phase 0-approved monorepo structure with `backend/`, `frontend/`, `docs/`, and `docker-compose.yml`.
Configure PostgreSQL 16 service in `docker-compose.yml` with a persistent volume and healthcheck.
Set up Python virtual environment, `requirements.txt`, `backend/app/config.py`, and `backend/.env.example`.
Initialize Vite React app in `frontend/`, install `react-router-dom`, `axios`, and `lucide-react`, and configure Tailwind CSS with the Slate & Indigo theme tokens.
Files & Folders to Create:
`docker-compose.yml`
`backend/requirements.txt`, `backend/.env.example`, `backend/app/config.py`, `backend/app/database.py`, `backend/app/main.py`
`frontend/package.json`, `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/src/main.jsx`
Expected Functionality: PostgreSQL accepts connections; `GET /health` on FastAPI returns `{"status": "ok"}`; React dev server renders base shell.
Completion Criteria: Clean startup of database, backend, and frontend with zero environment errors.
Testing Requirements: Verify PostgreSQL TCP connection and FastAPI `/health` endpoint via `httpx` smoke test.
Phase 2: Database Models and Migrations
Objective: Implement all 9 PostgreSQL tables in SQLAlchemy 2.0, generate Alembic migrations, and create deterministic seed data.
Tasks:
Create SQLAlchemy models for `users`, `ticket_categories`, `tickets`, `ticket_messages`, `attachments`, `ticket_status_history`, `notifications`, `cms_articles`, and `audit_logs`.
Configure foreign keys, cascade/restrict delete rules, indexes, and `created_at` / `updated_at` timestamps.
Initialize Alembic (`alembic init alembic`), wire `Base.metadata` in `env.py`, and generate/apply the initial migration.
Build `backend/seed.py` to create initial `admin`, `agent`, and `customer` accounts, 4 ticket categories, and 4 published FAQ articles. Obtain initial account passwords securely from environment variables or a one-time bootstrap process; never hardcode default passwords.
Files & Folders to Create:
`backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/versions/0001_initial_schema.py`
`backend/app/models/__init__.py`, `user.py`, `category.py`, `ticket.py`, `message.py`, `attachment.py`, `ticket_status_history.py`, `notification.py`, `cms_article.py`, `audit_log.py`
`backend/seed.py`
Expected Functionality: All 9 tables, foreign keys, and indexes exist in PostgreSQL; `seed.py` runs idempotently.
Completion Criteria: `alembic upgrade head` and `alembic downgrade base` execute cleanly; seeded records are queryable.
Testing Requirements: Integration tests verifying foreign key constraints, cascade/restrict deletion behavior, and unique constraints on `email`, `ticket_code`, and `slug`; verify that assignment `audit_logs` records persist with `ticket_id`, `performed_by_id`, `old_assigned_agent_id`, `new_assigned_agent_id`, `action_type`, and `created_at`.
Phase 3: Authentication and RBAC
Objective: Implement secure registration, rate-limited JWT login, active-account enforcement, and role-based route dependencies.
Tasks:
Implement `bcrypt` password hashing (cost factor 12) and `HS256` JWT signing/decoding in `security.py`.
Build sliding-window login rate limiter (5 failed attempts / 60s) in `rate_limiter.py` using shared/atomic storage.
Implement `get_current_user` (checking `is_active == True` and authoritative DB `role`) and `require_roles(*roles)` dependencies.
Build `/api/v1/auth/register` (hardcoding `role = "customer"` and `is_active = True`), `/api/v1/auth/login`, and `/api/v1/auth/me`, plus global HTTP error handlers (including standardized `RequestValidationError` responses).
Files & Folders to Create:
`backend/app/core/security.py`, `backend/app/core/dependencies.py`, `backend/app/core/rate_limiter.py`, `backend/app/core/exceptions.py`
`backend/app/schemas/auth.py`, `backend/app/routers/auth.py`
Expected Functionality: Users register as `customer`, obtain JWT tokens on login, get blocked after 5 rapid failed logins (`429` with `Retry-After`), and deactivated users are denied access (`403`).
Completion Criteria: All auth endpoints return standardized JSON responses and enforce RBAC guards.
Testing Requirements: Unit tests for JWT expiry/tampering and password hashing; API tests for privilege-escalation prevention on registration, rate limiting (`429`), and deactivated account blocking (`403`).
Phase 4: Customer Ticket Management
Objective: Enable customers to create tickets with categories, list their own tickets, view thread details, and post replies.
Tasks:
Implement ticket code generator (`SUP-1001` sequence) and active `category_id` validation.
Automatically log initial `ticket_status_history` entry (`old_status=None, new_status="open"`) upon ticket creation within the same transaction.
Build `POST /api/v1/tickets`, `GET /api/v1/tickets/my`, `GET /api/v1/tickets/{id}`, and `POST /api/v1/tickets/{id}/messages`.
Enforce strict ownership (`ticket.customer_id == current_user.id`) and filter out `is_internal_note == True` messages for customer callers.
Files & Folders to Create:
`backend/app/schemas/ticket.py`, `backend/app/schemas/message.py`
`backend/app/services/ticket_service.py`
`backend/app/routers/tickets.py`
Expected Functionality: Customers create and view only their own tickets and public conversation messages.
Completion Criteria: Cross-customer access attempts return `403 Forbidden`; internal notes never leak to customer responses.
Testing Requirements: API tests verifying ownership isolation, category validation, initial status history creation, and internal-note redaction for customers.
Phase 5: Agent Dashboard and Queue Management
Objective: Provide agents and admins with queue filtering, ticket assignment, 5-status lifecycle transitions, audit logging, and internal note posting.
Tasks:
Build `GET /api/v1/agent/tickets` supporting filters for `status` (`open`, `in_progress`, `pending`, `resolved`, `closed`), `priority`, `category_id`, `assignee`, and keyword search.
Build `PATCH /api/v1/agent/tickets/{id}` to assign/reassign agents (recording events in `audit_logs`), adjust priority, and transition statuses.
Record every status change in `ticket_status_history` with `changed_by_id`, `old_status`, `new_status`, and optional `note` inside a single database transaction.
Enable `is_internal_note = True` in `POST /api/v1/tickets/{id}/messages` exclusively for `agent` and `admin` roles.
Files & Folders to Create:
`backend/app/routers/agent.py`
Updates to `backend/app/services/ticket_service.py` and `backend/app/schemas/ticket.py`
Expected Functionality: Agents filter queues, claim/reassign tickets, transition tickets through all 5 statuses, and collaborate via internal notes.
Completion Criteria: Customers receive `403 Forbidden` on `/api/v1/agent/*`; status transitions and assignment changes persist atomically in `ticket_status_history` and `audit_logs`.
Testing Requirements: API tests covering queue filters, all 5 status transitions, invalid transition rejection (`409`), assignment `audit_logs` records, internal note creation, and RBAC denial for customers.
Phase 6: File Upload and Secure Downloads
Objective: Implement hardened multipart file uploads with magic-byte validation and ownership-checked downloads using MVP private local storage.
Tasks:
Build `file_validator.py` checking the `10 MB` (`10,485,760` bytes) per-file limit (`413` if exceeded), rejecting empty `0`-byte files (`400` `VALIDATION_ERROR`), and validating the extension allow-list (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.docx`, `.txt`), client-declared `content_type`, and actual file signature/content (including DOCX ZIP/XML package structure and UTF-8 without null bytes for `.txt`), returning `400` `INVALID_FILE_TYPE` on mismatches. Configure `UPLOAD_DIR` (`backend/uploads/`) and `MAX_UPLOAD_BYTES` (`10485760`) through environment settings.
Normalize both `/` and `\` path separators before sanitizing the original filename, reject path-traversal attempts, and prevent CRLF/header injection. Generate a UUID4 filename and save files under a private ticket path such as `backend/uploads/tickets/{ticket_id}/{uuid4}.{ext}`. Store the relative `storage_path` and attachment metadata (`original_filename`, `stored_filename`, `mime_type`, `file_size_bytes`) in PostgreSQL; never expose internal paths in API responses. Clean up saved files if PostgreSQL persistence fails, and clean up temporary buffers/files after processing.
Implement `POST /api/v1/tickets/{id}/attachments` and `GET /api/v1/attachments/{id}/download` with ticket ownership or `agent`/`admin` verification, safe path resolution beneath `UPLOAD_DIR`, `Content-Disposition: attachment`, and `X-Content-Type-Options: nosniff`.
Files & Folders to Create:
`backend/app/core/file_validator.py`, `backend/app/schemas/attachment.py`, `backend/app/routers/attachments.py`
Expected Functionality: Valid files upload and download securely; empty (`0`-byte), executable, spoofed-MIME, unsupported, or oversized (`> 10 MB`) files are rejected before permanent storage.
Completion Criteria: Direct static URL access to `/uploads` is disabled; unauthorized users receive `403` on download; failed DB inserts roll back saved files.
Testing Requirements: Unit tests for magic-byte inspection and filename sanitization; API tests uploading valid PDF/PNG/JPG/JPEG/DOCX/TXT files, `0`-byte files, spoofed `.exe` renamed to `.pdf`, oversized files (`413`), DB-failure file cleanup, and unauthorized download attempts.
Phase 7: Knowledge Base and CMS
Objective: Build public FAQ/article browsing and admin-only CMS CRUD with draft/publish visibility controls.
Tasks:
Implement public endpoints `GET /api/v1/kb/articles` (`?q=&category=`) and `GET /api/v1/kb/articles/{slug}` returning only `is_published == True` articles (`404` for drafts or missing slugs).
Implement admin endpoints `GET /api/v1/admin/cms/articles`, `POST /api/v1/admin/cms/articles`, `PUT /api/v1/admin/cms/articles/{id}`, and `DELETE /api/v1/admin/cms/articles/{id}`.
Auto-generate/validate unique URL slugs, manage `published_at` and `updated_at` timestamps according to publish/edit/unpublish rules, and enforce `require_roles("admin")` on all write/draft endpoints.
Files & Folders to Create:
`backend/app/schemas/cms.py`, `backend/app/routers/cms.py`
Expected Functionality: Draft articles remain invisible on public endpoints until toggled to `is_published = True`.
Completion Criteria: Public search filters by keyword and category; non-admin users receive `403` on CMS mutations.
Testing Requirements: API tests verifying draft invisibility, publish/unpublish `published_at` behavior, search filtering, and RBAC enforcement.
Phase 8: Notifications, Ticket History and Admin Management
Objective: Complete audit history endpoints, in-app notification triggers, ticket category management, and admin user role/activation controls.
Tasks:
Implement `notification_service.py` to emit notifications on ticket assignment/reassignment (skipping duplicate/unassigned cases), status change, and new public reply (notifying assigned agent on customer public reply if assigned, notifying customer on agent/admin public reply, and suppressing customer notifications on internal notes).
Build `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, and `POST /api/v1/notifications/read-all`.
Build `GET /api/v1/tickets/{id}/history` returning chronological status audit events.
Build category endpoints (`GET /api/v1/categories`, `GET/POST/PATCH /api/v1/admin/categories`) and users management (`GET /api/v1/admin/users`, `PATCH .../role`, `PATCH .../status`) with guardrails preventing admins from deactivating or demoting themselves, blocking last-admin demotion/deactivation, and handling active assigned tickets on agent deactivation or role demotion.
Files & Folders to Create:
`backend/app/services/notification_service.py`, `backend/app/schemas/notification.py`, `backend/app/schemas/category.py`, `backend/app/schemas/user.py`
`backend/app/routers/notifications.py`, `backend/app/routers/admin.py`
Expected Functionality: Users can view and mark in-app notifications as read/unread through the notifications API; the frontend refreshes or polls for updates in the MVP. Admins manage categories, user roles, and active status.
Completion Criteria: Deactivated users are immediately blocked from logging in or using existing JWTs; inactive categories cannot be selected on new tickets; agent deactivation/demotion checks assigned tickets.
Testing Requirements: API tests for notification read/unread counts, public-reply notifications, ticket history chronology, category deactivation, and user activation/deactivation/reassignment.
Phase 9: Frontend Integration and UI Refinement
Objective: Connect all React + Vite + Tailwind CSS pages to the FastAPI backend using the Slate & Indigo enterprise design system.
Tasks:
Build `AuthContext.jsx`, Axios JWT interceptor (`client.js`), role-guarded routes, responsive sidebar + mobile drawer (`AppShell.jsx`, `MobileDrawer.jsx`), and `NotificationsDropdown.jsx`.
Implement Public pages (`KnowledgeBasePage.jsx`, `ArticleDetailPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`).
Implement Customer pages (`CustomerTicketsPage.jsx`, `CreateTicketPage.jsx` with `FileDropzone.jsx`, `TicketDetailPage.jsx` with `TicketHistoryTimeline.jsx`).
Implement Agent (`AgentQueuePage.jsx`, `AgentTicketDetailPage.jsx`) and Admin (`AdminDashboardPage.jsx`, `AdminCmsPage.jsx`, `AdminCategoriesPage.jsx`, `AdminUsersPage.jsx`) screens.
Add reusable `LoadingSkeleton`, `EmptyState`, `ErrorBanner`, `ConfirmDialog`, `PaginationBar`, and `SearchFilterBar` components across every screen.
Files & Folders to Create:
All files under `frontend/src/api/`, `frontend/src/context/`, `frontend/src/components/`, and `frontend/src/pages/`
Expected Functionality: Seamless multi-page experience across desktop and mobile viewports with consistent loading, empty, error, and confirmation states.
Completion Criteria: Zero broken routes, clean role navigation, and full end-to-end UI parity with backend APIs.
Testing Requirements: Component rendering checks and responsive viewport verification (`1280x800` desktop and `390x844` mobile).
Phase 10: Testing, Security Verification, Documentation and Deployment
Objective: Execute the full Pytest and Playwright suites, verify security controls, finalize documentation, and validate Docker Compose deployment.
Tasks:
Run all Pytest unit and integration tests with coverage reporting.
Run Playwright end-to-end browser workflows across Customer, Agent, and Admin journeys.
Perform security verification checklist (RBAC boundaries, upload spoofing, rate limiting, internal note isolation, assignment audit logging, and safe filename headers).
Verify full-stack `docker-compose up --build` startup and capture UI/test screenshots for submission.
Files & Folders to Create:
`backend/tests/unit/*`, `backend/tests/integration/*`, `frontend/e2e/*`, `frontend/playwright.config.js`
Expected Functionality: All required unit, API integration, and Playwright E2E tests pass in a reproducible environment; record test results and coverage.
Completion Criteria: All project documentation verified against the implementation; submission package compiled with screenshots and test logs.
Testing Requirements: Full execution of `pytest` and `npx playwright test` with zero failures.