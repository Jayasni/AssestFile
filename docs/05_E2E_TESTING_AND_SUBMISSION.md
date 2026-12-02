05. End-to-End Testing & Final Submission Guide
1. Testing Strategy Overview
Quality assurance for the Customer Support Portal with Knowledge Base is organized into three layers:
Backend Unit & API Integration Tests (`pytest` + FastAPI `TestClient`): Verify password hashing, JWT validation/expiration, sliding-window login rate limiting (`429` + `Retry-After`), RBAC and ticket ownership checks, internal-note isolation, ticket status transitions (`409` on invalid transitions), `audit_logs` assignment records, notification triggers, CMS draft/publish `published_at` rules, and MVP file validation/storage/rollback cleanup (`backend/uploads/`, `10 MB` max, `0`-byte rejection, `.pdf`/`.png`/`.jpg`/`.jpeg`/`.docx`/`.txt` content validation, safe `Content-Disposition` and `X-Content-Type-Options: nosniff` headers).
Frontend End-to-End Browser Tests (`Playwright`): Verify complete user journeys across `customer`, `agent`, and `admin` roles, public Knowledge Base search/reading, ticket creation with file upload, ticket replies/internal notes, status/priority/assignment updates, notification read/unread workflows, and responsive layout behavior (`1280x800` desktop and `390x844` mobile).
Deployment & Security Verification: Validate clean container startup via `docker-compose up --build`, confirm `backend/uploads/` is not exposed as a public static route, confirm `.env` and secrets are excluded from Git, and collect test logs and UI screenshots for submission.
Test isolation requirement: Run automated tests against a dedicated test PostgreSQL database, dedicated test accounts/fixtures, and a temporary upload directory. Never run destructive migration or cleanup commands against development or production data.
2. Test Environment & Execution Commands
2.1 Backend Test Suite (`pytest`)
Configure the test environment to use a dedicated test database and an isolated temporary `UPLOAD_DIR`. Tests should create their own predictable records using fixtures and clean up test data/files after execution.
`TEST_DATABASE_URL` is mandatory and must identify a PostgreSQL database different from the configured backend development database. The test fixture checks this before running cleanup. Alembic reads `DATABASE_URL`, so temporarily set `DATABASE_URL` to the isolated test URL when applying migrations; never run destructive migration commands against the development database. Changing Compose's `POSTGRES_PASSWORD` does not rotate the role password in an already initialized PostgreSQL volume.
Run:
```bash
cd backend
pytest -v --cov=app --cov-report=term-missing
```
Migration reversibility checks may be run against a disposable test database only:
```bash
alembic upgrade head
alembic downgrade base
```
Do not run `alembic downgrade base` against a development or production database because it removes the schema.
2.2 Frontend End-to-End Suite (`Playwright`)
Install dependencies and Playwright's Chromium browser once:
```bash
cd frontend
npm install
npx playwright install chromium
npx playwright test
```
Run the E2E suite against the test instance of the full-stack application, using dedicated test accounts and seeded/fixture data. Do not use production accounts or production data.
For debugging or visual inspection:
```bash
npx playwright test --headed
npx playwright show-report
```

Current Phase 10 configuration:
- `frontend/playwright.config.ts`
- `frontend/e2e/role-flows.spec.ts`
- Projects: desktop, mobile, tablet, laptop, and wide-desktop
- Mutation workflows are intentionally executed once on desktop
- Public/RBAC and responsive overflow workflows execute across viewport projects
3. End-to-End Playwright Test Scenarios (`frontend/e2e/`)
3.1 `auth-rbac.spec.js` — Authentication, Registration & Role Guards
Public KB Access: Unauthenticated visitors can open `/kb`, search published article titles and content, browse article categories, and read recently updated and curated popular guides. Article details render sanitized Markdown and show related published articles. Draft articles are not visible. Customer, agent, and admin sessions remain available when users visit public Knowledge Base pages.
Customer Self-Registration & Login: New users can register on `/register` (receiving the `customer` role) and sign in on `/login`.
Invalid Credentials & Rate-Limit Feedback: Failed login attempts display a clear error without revealing whether the email exists, and repeated rapid failures surface rate-limit feedback (`429` with `Retry-After`).
Deactivated Account Blocking: Deactivated accounts (`is_active = false`) cannot sign in or access protected routes.
Route & RBAC Enforcement: Customers attempting to visit `/agent/queue` or `/admin/*` are blocked/redirected according to role guards, and agents cannot access `/admin/*`.
3.2 `customer-tickets.spec.js` — Customer Ticket Creation, Attachments & Replies
Ticket Submission: Authenticated customers navigate to `/tickets/new`, select an active category and priority (`low`, `medium`, `high`, `urgent`), attach a valid file (`<= 10 MB`, e.g., `.png`, `.pdf`, `.jpg`, `.jpeg`, `.txt`, `.docx`), and submit the ticket (`status = open`).
Validation & Error Feedback: Submitting empty required fields, an oversized file (`> 10 MB`), an empty `0`-byte file, or a mismatched/unsupported file type surfaces clear inline or banner error messages.
Ticket List, Search & Pagination: `/tickets` displays the customer's tickets with status/priority badges, search/filter controls, and pagination.
Thread & History Inspection: Opening `/tickets/:id` renders the ticket description, public conversation thread, attachment download trigger, and status history timeline, and allows posting a public customer reply.
Customer Notification: After an agent posts a public reply, the customer receives an in-app notification and can mark it as read. An internal note must not generate a customer notification.
3.3 `agent-workflow.spec.js` — Agent Queue Triage, Status Transitions & Internal Notes
Queue Filtering & Search: Agents sign in and filter `/agent/queue` by status (`open`, `in_progress`, `pending`, `resolved`, `closed`), priority, category, assignment state, or keyword.
Ticket Assignment, Priority & Status Updates: On `/agent/tickets/:id`, an agent assigns/reassigns the ticket, updates priority, and performs valid status transitions (`open -> in_progress -> pending -> resolved -> closed`) and authorized reopening to `open`/`in_progress`, verifying status changes in the ticket history timeline.
Assignment Audit: Verify that assignment and reassignment create the expected `audit_logs` records, including the ticket, acting user, previous assignee, new assignee, action type, and timestamp.
Public Reply vs. Internal Note: Agents post both a public customer-visible reply and an internal note (`is_internal_note = true`).
Internal Note Isolation: Logging in as the owning customer confirms the public reply is visible while the internal note is never displayed and does not trigger a customer notification.
3.4 `admin-cms.spec.js` — Admin Categories, CMS Articles & User Management
Category Management: Admins create a new category and toggle `is_active`, verifying active categories appear for ticket creation while inactive categories do not.
CMS Draft/Publish Lifecycle: Admins search and filter the paginated article list by title/content, category, and publication status; create and edit title, slug, category, summary, meta description, Markdown content, and visibility; verify a draft is hidden on `/kb`; publish it; unpublish it; and delete test articles via confirmation dialog. Category filtering is case-insensitive.
User Role & Activation Administration: Admins view `/admin/users`, update user roles/active status, and verify self-lockout / last-admin guards prevent invalid self-demotion or deactivation.
Responsive Layout Check: Verify key views (`AppShell`, sidebar/mobile drawer, tables, and forms) render cleanly at both desktop (`1280x800`) and mobile (`390x844`) viewports.
3.5 `notifications.spec.js` — In-App Notification Workflows
Verify the assigned agent receives a notification when a customer posts a public reply to an assigned ticket.
Verify the customer receives a notification when an agent/admin posts a public reply.
Verify internal notes do not generate customer notifications.
Verify assignment/reassignment notifications go to the new active assignee and do not create duplicate notifications for unchanged assignments.
Verify users can mark one notification as read and mark all notifications as read; unread counts update correctly.
4. Pre-Submission Security & Architecture Verification Checklist
[ ] All 9 PostgreSQL tables (`users`, `ticket_categories`, `tickets`, `ticket_messages`, `attachments`, `ticket_status_history`, `audit_logs`, `notifications`, `cms_articles`) are created and migration reversibility is verified on a disposable test database using `alembic upgrade head` and `alembic downgrade base`.
[ ] `backend/seed.py` runs idempotently without hardcoded default passwords.
[ ] Passwords use `bcrypt` (cost 12); JWTs use `HS256` with `60`-minute expiration; inactive accounts (`is_active = false`) and unauthorized roles are denied access with the documented status codes.
[ ] Login rate limiting (`5` failed attempts / `60s`) returns `429` with `Retry-After` using shared/atomic storage.
[ ] MVP file storage (`backend/uploads/`) is outside public static serving, enforces `0`-byte rejection (`400`), `10 MB` cap (`413`), `.pdf`/`.png`/`.jpg`/`.jpeg`/`.docx`/`.txt` content validation (`400`), safe path/header sanitization, rollback cleanup on DB failure, and protected downloads (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`).
[ ] Status transitions, `ticket_status_history`, `audit_logs` assignment records, message notifications (no customer notifications for internal notes), and CMS `published_at` rules follow the documented transaction and lifecycle rules.
[ ] Automated tests use a dedicated test database, dedicated test accounts/fixtures, and a temporary upload directory; test data and temporary files are cleaned up.
[ ] No `.env` files, secrets, tokens, or uploaded test artifacts are committed to Git.
[ ] All `pytest` unit/integration tests and `npx playwright test` E2E tests pass with zero failures.
5. Final Submission Package Structure
Prepare a clean submission directory or archive containing:
Source Code & Configuration: `docker-compose.yml`, `.gitignore`, `backend/`, `frontend/`, and `docs/` (`01` through `06`).
Test Execution Evidence: Saved output logs from `pytest` (including coverage summary) and `npx playwright test`.
UI & Workflow Screenshots: Annotated screenshots covering:
Public Knowledge Base (`/kb`) and article detail (`/kb/:slug`)
Login / Registration & role-protected navigation
Customer ticket creation (`/tickets/new`), ticket list (`/tickets`), and ticket thread/history (`/tickets/:id`)
Agent queue (`/agent/queue`) and ticket triage/internal notes (`/agent/tickets/:id`)
Admin CMS, categories, and user management (`/admin/*`)
Notification list/read state
Desktop (`1280x800`) and mobile (`390x844`) views
Setup & Run Notes: Clear instructions to start PostgreSQL, apply Alembic migrations, run `seed.py`, start FastAPI and React/Vite (or `docker-compose up --build`), configure the test environment, and execute both test suites.