01. System Architecture & Repository Blueprint
1. System Overview & Scope Separation
The Customer Support Portal with Knowledge Base is a full-stack web application built with React + Vite + Tailwind CSS, Python + FastAPI, SQLAlchemy + Alembic, and PostgreSQL. It enforces strict JWT authentication and Role-Based Access Control (RBAC) across three distinct roles: `customer`, `agent`, and `admin`.
Essential Assignment Scope vs. Optional Enhancements
Essential Core Requirements (Mandatory):
Multi-page React UI with role-aware navigation and protected routes.
FastAPI REST backend with JWT authentication and `customer` / `agent` / `admin` RBAC.
PostgreSQL relational schema managed via SQLAlchemy and Alembic migrations (`users`, `tickets`, `ticket_messages`, `attachments`, `ticket_categories`, `ticket_status_history`, `notifications`, `cms_articles`).
Customer ticket submission with category selection (`category_id`), priority (`low`, `medium`, `high`, `urgent`), optional agent assignment (`assigned_agent_id`), validated file uploads, and 5-state lifecycle tracking (`open`, `in_progress`, `pending`, `resolved`, `closed`).
Agent ticket queue triage, status transitions, public replies, internal notes (`is_internal BOOLEAN DEFAULT FALSE`), and audit history.
Admin CMS management for Knowledge Base/FAQ articles, ticket category management, and user activation/role administration.
In-app user notifications for ticket updates and replies.
Automated unit, API integration (Pytest), and end-to-end (Playwright) test suites.
Optional Enhancements (Post-MVP):
Outbound SMTP email digests alongside in-app notifications.
S3-compatible object storage adapter replacing local isolated disk storage.
SLA countdown timers and automated escalation rules.
---
2. High-Level System Architecture Diagram
```mermaid
flowchart TB
    subgraph Client["Client Layer — React + Vite + Tailwind CSS"]
        direction TB
        PubUI["Public Module<br/>/kb, /kb/:slug, /login, /register"]
        CustUI["Customer Module<br/>/tickets, /tickets/new, /tickets/:id"]
        AgentUI["Agent Module<br/>/agent/queue, /agent/tickets/:id"]
        AdminUI["Admin Module<br/>/admin, /admin/cms, /admin/categories, /admin/users"]
        NotifUI["Shared Header Module<br/>Notifications Dropdown & Role Pill"]
    end

    subgraph APIGateway["Backend Layer — FastAPI + Python"]
        direction TB
        PubAPI["Public APIs (/api/v1/auth/*, /api/v1/kb/*, /api/v1/categories)<br/>Rate-Limited Login, Self-Registration, Published FAQs"]
        AuthGuard["Security & RBAC Middleware<br/>JWT Verification, Role Guards, Ownership & Active Checks"]
        TicketSvc["Ticket & History Service<br/>CRUD, 5-Status Transitions, Reopening, Audit Timeline"]
        MsgSvc["Thread & Internal Note Service<br/>Public Replies & Agent/Admin Internal Notes"]
        UploadSvc["Secure File Service<br/>Configurable Limits, MIME/Magic-Byte Check, UUID Disk Store"]
        NotifSvc["Notification Service<br/>Event Triggers & Read/Unread State"]
        AdminSvc["Admin, Category & CMS Services<br/>Categories, User Activation/Roles, CMS Articles"]
    end

    subgraph Storage["Persistence & Isolated Storage"]
        DB[("PostgreSQL Database<br/>9 Normalized Tables via SQLAlchemy/Alembic")]
        Disk["Isolated Local Upload Volume (/uploads)<br/>UUID Filenames (No Direct Static Access)"]
    end

    PubUI -->|HTTPS JSON| PubAPI
    CustUI & AgentUI & AdminUI & NotifUI -->|HTTPS JSON / Multipart + Bearer JWT| AuthGuard

    AuthGuard --> TicketSvc & MsgSvc & UploadSvc & NotifSvc & AdminSvc
    PubAPI --> DB
    TicketSvc & MsgSvc & NotifSvc & AdminSvc --> DB
    UploadSvc --> DB
    UploadSvc --> Disk
```
---
3. Public vs. Protected API Boundary
Access Zone	Route Prefix	Authentication	Authorization & Security Rules
Public Zone	`/api/v1/auth/register`, `/api/v1/auth/login`	None	Public access; `/login` is rate-limited; `/register` hardcodes `role = 'customer'` and `is_active = TRUE`.
Public Zone	`/api/v1/kb/articles`, `/api/v1/kb/articles/{slug}`, `/api/v1/categories`	None	Read-only public access to `is_published = TRUE` articles and `is_active = TRUE` categories.
Authenticated User Zone	`/api/v1/auth/me`, `/api/v1/notifications/*`	Valid Bearer JWT	Active user (`is_active = TRUE`) accessing only their own profile and notifications.
Customer / Owner Zone	`/api/v1/tickets`, `/api/v1/tickets/{id}`, `/api/v1/tickets/{id}/messages`, `/api/v1/tickets/{id}/history`, `/api/v1/attachments/{id}/download`	Valid Bearer JWT	Active user required; customers can create tickets and access only tickets where `customer_id == current_user.id`. Internal notes (`is_internal = TRUE`) are excluded for customers.
Agent & Admin Zone	`/api/v1/agent/tickets`, `/api/v1/agent/tickets/{id}`	Valid Bearer JWT	Requires active user with `role IN ('agent', 'admin')`. Full queue visibility, assignment/reassignment, priority/status changes, public replies, and internal notes.
Admin-Only Zone	`/api/v1/admin/*`, `/api/v1/admin/cms/*`, `/api/v1/admin/categories/*`, `/api/v1/admin/users/*`	Valid Bearer JWT	Requires active user with `role == 'admin'`. Manages CMS articles, ticket categories, user roles, and account activation.
---
4. Core Domain Rules: Tickets, Messages, Attachments, Agents & Status Lifecycle
4.1 Ticket Model Requirements
`priority`: Enumerated values `low`, `medium`, `high`, `urgent` (default `medium`).
`assigned_agent_id`: Nullable foreign key referencing `users.id` (`ON DELETE SET NULL`), representing the currently assigned support agent (`NULL` when unassigned).
`category_id`: Foreign key referencing `ticket_categories.id` (`ON DELETE RESTRICT`), linking every ticket to a ticket category.
4.2 Ticket Messages & Visibility Rules (`ticket_messages`)
`is_internal`: Boolean column (`is_internal BOOLEAN NOT NULL DEFAULT FALSE`).
Public Replies (`is_internal = FALSE`): Visible to the ticket's owning `customer` as well as authorized `agent` and `admin` users.
Internal Notes (`is_internal = TRUE`): Visible only to authorized `agent` and `admin` users; never returned to or visible by `customer` users.
4.3 Attachment Relationships & Isolated Local Storage (`attachments`)
Relationships & Fields:
`ticket_id`: Foreign key referencing `tickets.id` (`ON DELETE CASCADE`).
`message_id`: Nullable foreign key referencing `ticket_messages.id` (`ON DELETE SET NULL`), allowing attachments on initial ticket creation or on specific thread messages.
`uploaded_by`: Foreign key referencing `users.id` (`ON DELETE RESTRICT`).
`original_filename`: Sanitized client-supplied filename.
`stored_filename`: Randomized `<uuid4>.<ext>` filename on disk.
`content_type`: Verified MIME/content type (e.g., `application/pdf`, `image/png`, `image/jpeg`, `text/plain`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
`file_size`: Stored file size in bytes (enforced against configurable `MAX_UPLOAD_BYTES`, default `10 MB`).
`storage_path`: Isolated path within the local upload directory (e.g., `uploads/<stored_filename>`).
`created_at`: Timestamp when the attachment was recorded.
Isolated Local Storage & Protected Download: Initial implementation stores files in a non-public local directory (`backend/uploads/`) outside static file serving, enforcing configurable size/MIME/magic-byte checks on upload and serving files only via `GET /api/v1/attachments/{id}/download` after verifying ticket ownership or `agent`/`admin` role.
4.4 Agent Permissions
Authorized `agent` users (along with `admin` users) are permitted to:
View all tickets in the support queue and inspect full ticket details, public replies, internal notes, attachments, and status history.
Assign unassigned tickets to themselves or to an active agent, and reassign tickets between active agents.
Reply to tickets with public customer-facing messages (`is_internal = FALSE`).
Add internal notes (`is_internal = TRUE`) for staff collaboration.
Change ticket priority (`low`, `medium`, `high`, `urgent`) and change ticket status across the five-state workflow.
4.5 Five Ticket Status Transitions & Reopening Policy
The five supported statuses are `open`, `in_progress`, `pending`, `resolved`, and `closed`:
`open` -> `in_progress` or `pending`: Agent begins triage/work (`in_progress`) or awaits external/customer input (`pending`).
`in_progress` -> `pending`, `resolved`, or `open`: Agent pauses on waiting input (`pending`), marks solution provided (`resolved`), or returns to `open`.
`pending` -> `in_progress` or `resolved`: Work resumes once information arrives (`in_progress`), or is resolved (`resolved`).
`resolved` -> `closed` (or reopened): Ticket is finalized as `closed` after confirmation/window; may also transition back to `open` or `in_progress` under the reopening policy.
`closed` -> (Reopening Policy): `closed` is a terminal state for routine triage; reopening a `closed` ticket requires an authorized `agent` or `admin` explicitly transitioning it back to `open` or `in_progress` with an audit history note (customers cannot self-reopen `closed` tickets directly). Every status transition is recorded in `ticket_status_history`.
---
5. Authentication Security & API Contract Standards
5.1 Authentication & Transport Security
Password Hashing: Passwords must be hashed using Argon2id or bcrypt before storage; plaintext passwords are never persisted or logged.
JWT Expiration: Access tokens are signed with a strong secret and include a short-lived `exp` claim; expired or malformed tokens are rejected with `401 Unauthorized`.
Secret Management: JWT signing secrets, database credentials, and upload limits must be loaded from environment variables/secret managers (`.env` / runtime secrets) and never hardcoded in source control.
HTTPS in Production: Production deployments must terminate TLS/HTTPS so JWT bearer tokens and credentials are encrypted in transit.
Backend Authorization & Inactive User Restrictions: All protected endpoints enforce backend RBAC and ownership checks (`403 Forbidden` when unauthorized), and `is_active = FALSE` accounts are blocked from authenticating or accessing protected resources (`403 Forbidden`).
5.2 API Pagination & Standardized Success/Error Responses
Pagination: Collection list endpoints (`GET /api/v1/tickets/my`, `GET /api/v1/agent/tickets`, `GET /api/v1/kb/articles`, `GET /api/v1/notifications`, `GET /api/v1/admin/users`) use `page` (default `1`) and `limit` (default `20`, capped at `100`) query parameters and return `items` plus nested `pagination` metadata containing `page`, `limit`, `total`, and `total_pages`.
Standardized Success Responses: Endpoints return consistent JSON payloads (or HTTP status codes such as `201 Created` on creation and `204 No Content` on deletion) with predictable field names and ISO-8601 timestamps.
Standardized Error Responses: All `4xx`/`5xx` errors return a uniform JSON error object containing an error `code`, human-readable `message`, and optional `details` for validation/field errors.
---
6. Standardized Project Folder Structure
```text
customer-support-portal/
├── docs/
│   ├── 01_SYSTEM_ARCHITECTURE.md
│   ├── 02_DATABASE_SCHEMA.md
│   ├── 03_API_AND_SECURITY_SPEC.md
│   ├── 04_STEP_BY_STEP_BUILD_PHASES.md
│   ├── 05_E2E_TESTING_AND_SUBMISSION.md
│   └── 06_UI_DESIGN_SYSTEM_AND_THEME.md
├── backend/
│   ├── alembic/
│   │   ├── versions/
│   │   └── env.py
│   ├── app/
│   │   ├── main.py                     # FastAPI initialization, CORS, exception handlers, routers
│   │   ├── config.py                   # Pydantic Settings (.env configuration & upload limits)
│   │   ├── database.py                 # SQLAlchemy engine, SessionLocal, Base
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── user.py                 # users table
│   │   │   ├── category.py             # ticket_categories table
│   │   │   ├── ticket.py               # tickets & ticket_status_history tables
│   │   │   ├── message.py              # ticket_messages table
│   │   │   ├── attachment.py           # attachments table
│   │   │   ├── notification.py         # notifications table
│   │   │   └── cms_article.py          # cms_articles table
│   │   ├── schemas/
│   │   │   ├── auth.py
│   │   │   ├── user.py
│   │   │   ├── category.py
│   │   │   ├── ticket.py
│   │   │   ├── message.py
│   │   │   ├── attachment.py
│   │   │   ├── notification.py
│   │   │   └── cms.py
│   │   ├── core/
│   │   │   ├── security.py             # Argon2id/bcrypt password hashing & JWT encode/decode
│   │   │   ├── dependencies.py         # get_current_user, require_roles, ownership & active checks
│   │   │   ├── rate_limiter.py         # Login brute-force protection
│   │   │   ├── exceptions.py           # Unified JSON error schema & HTTP handlers
│   │   │   └── file_validator.py       # Configurable size, MIME, magic-byte & path checks
│   │   ├── services/
│   │   │   ├── ticket_service.py       # Ticket creation, transitions, reopening & history logging
│   │   │   ├── notification_service.py # Notification creation & read-state helpers
│   │   │   ├── category_service.py     # Ticket category CRUD & active-state management
│   │   │   ├── cms_service.py          # CMS article slugs, drafts & publish workflow
│   │   │   └── user_service.py         # User role updates & activation/deactivation guards
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── tickets.py
│   │       ├── agent.py
│   │       ├── categories.py
│   │       ├── attachments.py
│   │       ├── notifications.py
│   │       ├── cms.py
│   │       └── admin.py
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── unit/
│   │   │   ├── test_security.py
│   │   │   └── test_file_validator.py
│   │   └── integration/
│   │       ├── test_auth_rbac.py
│   │       ├── test_tickets_history.py
│   │       ├── test_attachments.py
│   │       ├── test_notifications.py
│   │       └── test_admin_cms.py
│   ├── uploads/                        # Git-ignored isolated local storage for UUID files
│   ├── seed.py                         # Initial admin/agent/customer users, categories & FAQs
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── e2e/
│   │   ├── auth-rbac.spec.js
│   │   ├── customer-tickets.spec.js
│   │   ├── agent-workflow.spec.js
│   │   └── admin-cms.spec.js
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js               # Axios instance with JWT interceptor & error normalization
│   │   ├── context/
│   │   │   └── AuthContext.jsx         # Auth state, JWT persistence, active user & role
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.jsx
│   │   │   │   ├── SidebarNav.jsx
│   │   │   │   ├── Topbar.jsx
│   │   │   │   └── MobileDrawer.jsx
│   │   │   ├── routing/
│   │   │   │   ├── ProtectedRoute.jsx
│   │   │   │   └── RoleRoute.jsx
│   │   │   ├── ui/
│   │   │   │   ├── StatusBadge.jsx
│   │   │   │   ├── PriorityBadge.jsx
│   │   │   │   ├── PaginationBar.jsx
│   │   │   │   ├── SearchFilterBar.jsx
│   │   │   │   ├── EmptyState.jsx
│   │   │   │   ├── LoadingSkeleton.jsx
│   │   │   │   ├── ErrorBanner.jsx
│   │   │   │   └── ConfirmDialog.jsx
│   │   │   ├── notifications/
│   │   │   │   └── NotificationsDropdown.jsx
│   │   │   └── tickets/
│   │   │       ├── FileDropzone.jsx
│   │   │       ├── MessageThread.jsx
│   │   │       ├── ReplyComposer.jsx
│   │   │       └── TicketHistoryTimeline.jsx
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   │   ├── KnowledgeBasePage.jsx
│   │   │   │   ├── ArticleDetailPage.jsx
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   └── RegisterPage.jsx
│   │   │   ├── customer/
│   │   │   │   ├── CustomerTicketsPage.jsx
│   │   │   │   ├── CreateTicketPage.jsx
│   │   │   │   └── TicketDetailPage.jsx
│   │   │   ├── agent/
│   │   │   │   ├── AgentQueuePage.jsx
│   │   │   │   └── AgentTicketDetailPage.jsx
│   │   │   └── admin/
│   │   │       ├── AdminDashboardPage.jsx
│   │   │       ├── AdminCmsPage.jsx
│   │   │       ├── AdminCategoriesPage.jsx
│   │   │       └── AdminUsersPage.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── playwright.config.js
│   ├── tailwind.config.js
│   └── package.json
└── docker-compose.yml
```