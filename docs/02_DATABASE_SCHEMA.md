02. PostgreSQL Database Schema & Relationships
1. Entity-Relationship Diagram (ERD)
```mermaid
erDiagram
    users ||--o{ tickets : "creates (customer_id)"
    users ||--o{ tickets : "assigned (assigned_agent_id, nullable)"
    ticket_categories ||--o{ tickets : "categorizes (category_id)"
    tickets ||--o{ ticket_messages : "contains"
    users ||--o{ ticket_messages : "authors"
    tickets ||--o{ attachments : "has"
    ticket_messages ||--o{ attachments : "attaches_to (message_id, nullable)"
    users ||--o{ attachments : "uploads"
    tickets ||--o{ ticket_status_history : "logs"
    users ||--o{ ticket_status_history : "changed_by"
    users ||--o{ notifications : "receives"
    tickets ||--o{ notifications : "references (ticket_id, nullable)"
    users ||--o{ cms_articles : "publishes (author_id, nullable)"
    users ||--o{ audit_logs : "performs"
    users ||--o{ audit_logs : "previously_assigned"
    users ||--o{ audit_logs : "newly_assigned"
    tickets ||--o{ audit_logs : "has_assignment_audit"

    users {
        int id PK
        varchar email UK
        varchar full_name
        text password_hash
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    ticket_categories {
        int id PK
        varchar name UK
        varchar slug UK
        text description "nullable"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    tickets {
        int id PK
        varchar ticket_code UK
        int customer_id FK
        int assigned_agent_id FK "nullable"
        int category_id FK
        varchar subject
        text description
        varchar priority
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }

    ticket_messages {
        int id PK
        int ticket_id FK
        int author_id FK
        text body
        boolean is_internal_note
        timestamptz created_at
        timestamptz updated_at
    }

    attachments {
        int id PK
        int ticket_id FK
        int message_id FK "nullable"
        int uploaded_by FK
        varchar original_filename
        varchar stored_filename UK
        varchar mime_type
        bigint file_size_bytes
        varchar storage_path
        timestamptz created_at
    }

    ticket_status_history {
        int id PK
        int ticket_id FK
        int changed_by_id FK
        varchar old_status "nullable"
        varchar new_status
        varchar note "nullable"
        timestamptz created_at
    }

    notifications {
        int id PK
        int user_id FK
        int ticket_id FK "nullable"
        varchar type
        varchar title
        text message
        boolean is_read
        timestamptz created_at
    }

    cms_articles {
        int id PK
        varchar slug UK
        varchar title
        varchar category
        varchar meta_description "nullable"
        text summary "nullable"
        text body_markdown
        boolean is_published
        timestamptz published_at "nullable"
        int author_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }

    audit_logs {
        int id PK
        int ticket_id FK
        int performed_by_id FK
        int old_assigned_agent_id FK "nullable"
        int new_assigned_agent_id FK "nullable"
        varchar action_type
        timestamptz created_at
    }
```
Nullable Columns Summary
Table	Nullable Column(s)	Reason
`ticket_categories`	`description`	Optional helper text displayed on ticket creation
`tickets`	`assigned_agent_id`	Ticket may be unassigned upon creation or if an agent is removed
`attachments`	`message_id`	File may be uploaded during initial ticket creation before a reply message exists
`ticket_status_history`	`old_status`, `note`	`old_status` is `NULL` on initial ticket creation; `note` is optional
`notifications`	`ticket_id`	Notification may be system-wide or non-ticket-scoped
`cms_articles`	`meta_description`, `summary`, `published_at`, `author_id`	Drafts have `published_at = NULL`; `author_id` becomes `NULL` if author user is deleted
---
2. Enumerated Domain Values
`users.role`: `'customer'`, `'agent'`, `'admin'`
`tickets.status` / `ticket_status_history.old_status` / `ticket_status_history.new_status`: `'open'`, `'in_progress'`, `'pending'`, `'resolved'`, `'closed'`
`tickets.priority`: `'low'`, `'medium'`, `'high'`, `'urgent'`
`notifications.type`: `'ticket_created'`, `'ticket_assigned'`, `'status_changed'`, `'new_reply'`
---
3. Detailed Table Specifications
3.1 `users`
Stores user authentication credentials, RBAC role assignments, and account activation status.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique user identifier
`email`	`VARCHAR(255)`	No	`NOT NULL`, `CHECK (email = LOWER(BTRIM(email)))`	Normalized lowercase email address
`full_name`	`VARCHAR(120)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(full_name)) > 0)`	Full display name
`password_hash`	`TEXT`	No	`NOT NULL`	Argon2id or bcrypt hash (plaintext never stored)
`role`	`VARCHAR(20)`	No	`NOT NULL DEFAULT 'customer'`, `CHECK (role IN ('customer', 'agent', 'admin'))`	RBAC role (`customer`, `agent`, `admin`)
`is_active`	`BOOLEAN`	No	`NOT NULL DEFAULT TRUE`	Account activation status
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Account creation timestamp
`updated_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Last profile, role, or status modification timestamp
Database-Level Rules:
Case-insensitive unique functional index `uq_users_email_lower ON users (LOWER(email))`.
`CHECK` constraint enforcing `role IN ('customer', 'agent', 'admin')` and lowercase trimmed email format.
Backend Validation Rules:
Normalize `email = email.strip().lower()` prior to insert/update; hash password with Argon2id or bcrypt; prevent deactivated users (`is_active = FALSE`) from authenticating or invoking protected endpoints; block self-registration from assigning `agent` or `admin` roles.
---
3.2 `ticket_categories`
Admin-managed categories used to classify and route incoming support tickets.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique category identifier
`name`	`VARCHAR(80)`	No	`UNIQUE NOT NULL`, `CHECK (LENGTH(BTRIM(name)) > 0)`	Category display name (e.g., `Billing & Invoices`)
`slug`	`VARCHAR(100)`	No	`UNIQUE NOT NULL`, `CHECK (LENGTH(BTRIM(slug)) > 0)`	URL-safe unique slug (e.g., `billing-invoices`)
`description`	`TEXT`	Yes	`NULL`	Optional guidance displayed on ticket creation
`is_active`	`BOOLEAN`	No	`NOT NULL DEFAULT TRUE`	Active categories are selectable on new tickets
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Creation timestamp
`updated_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Last modification timestamp
Database-Level Rules: Unique constraints on `name` and `slug`; `ON DELETE RESTRICT` when referenced by `tickets.category_id`.
Backend Validation Rules: Only `admin` users can create, rename, or deactivate categories; inactive categories (`is_active = FALSE`) cannot be assigned to newly created tickets.
---
3.3 `tickets`
Core support ticket entity linking customers, assigned agents, and ticket categories.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Internal numeric ticket ID
`ticket_code`	`VARCHAR(20)`	No	`UNIQUE NOT NULL`	Human-readable identifier (e.g., `SUP-1001`)
`customer_id`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE RESTRICT`	Customer who owns the ticket
`assigned_agent_id`	`INTEGER`	Yes	`NULL REFERENCES users(id) ON DELETE SET NULL`	Assigned support agent (`NULL` if unassigned)
`category_id`	`INTEGER`	No	`NOT NULL REFERENCES ticket_categories(id) ON DELETE RESTRICT`	Ticket classification category
`subject`	`VARCHAR(200)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(subject)) > 0)`	Ticket summary title
`description`	`TEXT`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(description)) > 0)`	Detailed problem description
`priority`	`VARCHAR(20)`	No	`NOT NULL DEFAULT 'medium'`, `CHECK (priority IN ('low', 'medium', 'high', 'urgent'))`	Ticket triage urgency level
`status`	`VARCHAR(20)`	No	`NOT NULL DEFAULT 'open'`, `CHECK (status IN ('open', 'in_progress', 'pending', 'resolved', 'closed'))`	Current 5-state lifecycle status
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Ticket submission timestamp
`updated_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Last update timestamp
Database-Level Rules vs. Backend Validation Rules:
Enforced in PostgreSQL: Foreign key existence (`customer_id`, `assigned_agent_id`, `category_id`), `UNIQUE` constraint on `ticket_code`, non-empty `subject`/`description`, and `CHECK` constraints on `status` (`open`, `in_progress`, `pending`, `resolved`, `closed`) and `priority` (`low`, `medium`, `high`, `urgent`).
Enforced in FastAPI Backend: Customer ownership verification (`ticket.customer_id == current_user.id` for `customer` role), verifying `assigned_agent_id` references an active user with `role IN ('agent', 'admin')`, verifying `category_id` has `is_active = TRUE` on ticket creation, enforcing valid status transitions and reopening permissions, and writing `ticket_status_history` rows within the same transaction.
---
3.4 `ticket_messages`
Conversation thread entries supporting both customer-visible replies and staff-only internal notes.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique message identifier
`ticket_id`	`INTEGER`	No	`NOT NULL REFERENCES tickets(id) ON DELETE CASCADE`	Parent ticket
`author_id`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE RESTRICT`	User who authored the message
`body`	`TEXT`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(body)) > 0)`	Message content
`is_internal_note`	`BOOLEAN`	No	`NOT NULL DEFAULT FALSE`	`FALSE` = public reply; `TRUE` = agent/admin internal note
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Message creation timestamp
`updated_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Last message edit timestamp
Constraints: Composite unique constraint `uq_ticket_messages_id_ticket UNIQUE (id, ticket_id)` to support PostgreSQL-level composite foreign key validation from `attachments`.
Internal Note Permissions & Visibility Rules:
Customers cannot create internal notes (`is_internal_note = TRUE` is rejected with `403 Forbidden` or forced to `FALSE` for `customer` callers).
Customers cannot read internal notes (messages with `is_internal_note = TRUE` are excluded at the query/serialization layer for `customer` requests).
Agents and admins can create and read internal notes on tickets they are authorized to access.
Internal notes must never trigger customer notifications.
---
3.5 `attachments`
Metadata for validated files attached to a ticket or a specific message, stored in isolated local storage.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique attachment identifier
`ticket_id`	`INTEGER`	No	`NOT NULL REFERENCES tickets(id) ON DELETE CASCADE`	Parent ticket
`message_id`	`INTEGER`	Yes	`NULL` (Composite FK `(message_id, ticket_id)` -> `ticket_messages(id, ticket_id) ON DELETE SET NULL (message_id)`)	Optional linked message guaranteed to belong to `ticket_id`
`uploaded_by`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE RESTRICT`	User who uploaded the file
`original_filename`	`VARCHAR(255)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(original_filename)) > 0)`	Sanitized original client filename
`stored_filename`	`VARCHAR(255)`	No	`UNIQUE NOT NULL`	Randomized `<uuid4>.<ext>` filename on disk
`mime_type`	`VARCHAR(100)`	No	`NOT NULL`	Verified MIME type (`application/pdf`, `image/png`, etc.)
`file_size_bytes`	`BIGINT`	No	`NOT NULL`, `CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760)`	File size in bytes (`1 B` to `10 MB`)
`storage_path`	`VARCHAR(500)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(storage_path)) > 0)`	Relative path inside isolated local storage (`uploads/<uuid4>.<ext>`)
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Upload timestamp
Security & Integrity Rules:
PostgreSQL Cross-Table Consistency: Enforced at the PostgreSQL level via PostgreSQL 15+ column-specific referential action:
    ```sql
    CONSTRAINT fk_attachments_message_ticket
        FOREIGN KEY (message_id, ticket_id)
        REFERENCES ticket_messages (id, ticket_id)
        ON DELETE SET NULL (message_id)
    ```
Using `ON DELETE SET NULL (message_id)` ensures that deleting a referenced message sets only `message_id` to `NULL` while preserving `ticket_id` (which is `NOT NULL`), and `MATCH SIMPLE` allows `message_id IS NULL` for ticket-level attachments.
MIME & Magic-Byte Validation: Backend validates file extension, declared `mime_type`, and binary file header magic bytes before saving.
Isolated Storage & Protected Downloads: Files are saved under `<uuid4>.<ext>` inside `backend/uploads/` outside public frontend/static web directories and streamed exclusively through `GET /api/v1/attachments/{id}/download` after verifying ticket ownership or `agent`/`admin` role.
Physical File Cleanup Policy: When a ticket or attachment is deleted, physical files in `backend/uploads/` are removed via a post-commit FastAPI background task, backed by a periodic orphan-file cleanup job comparing disk files against `attachments.stored_filename`.
---
3.6 `ticket_status_history`
Immutable audit trail capturing ticket creation and every subsequent status transition.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique history record ID
`ticket_id`	`INTEGER`	No	`NOT NULL REFERENCES tickets(id) ON DELETE CASCADE`	Ticket whose status changed
`changed_by_id`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE RESTRICT`	User responsible for the status event
`old_status`	`VARCHAR(20)`	Yes	`NULL`, `CHECK (old_status IS NULL OR old_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed'))`	Prior status (`NULL` on initial ticket creation)
`new_status`	`VARCHAR(20)`	No	`NOT NULL`, `CHECK (new_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed'))`	Resulting status
`note`	`VARCHAR(300)`	Yes	`NULL`	Optional transition or reopening reason
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Immutable transition timestamp
Audit Rules:
Initial ticket creation inserts a row with `old_status = NULL` and `new_status = 'open'`.
Every status update inserts a new row in the same database transaction; `ticket_status_history` is append-only (no `UPDATE` or `DELETE` endpoints exposed).
---
3.7 `notifications`
In-app user notifications triggered by ticket creation, assignment, status changes, and public replies.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique notification identifier
`user_id`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE CASCADE`	Recipient user
`ticket_id`	`INTEGER`	Yes	`NULL REFERENCES tickets(id) ON DELETE CASCADE`	Related support ticket (`NULL` if non-ticket notification)
`type`	`VARCHAR(40)`	No	`NOT NULL`, `CHECK (type IN ('ticket_created', 'ticket_assigned', 'status_changed', 'new_reply'))`	Notification event classification
`title`	`VARCHAR(160)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(title)) > 0)`	Short notification headline
`message`	`TEXT`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(message)) > 0)`	Notification summary text
`is_read`	`BOOLEAN`	No	`NOT NULL DEFAULT FALSE`	Read state (`FALSE` = unread)
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Event creation timestamp
Notification Rules:
Customer Notifications: Emitted when an agent is assigned, ticket status changes, or a public reply (`is_internal_note = FALSE`) is posted. Internal notes (`is_internal_note = TRUE`) never generate customer notifications.
Agent Notifications: Emitted when a ticket is assigned/reassigned to an agent or when a customer posts a new reply on an assigned ticket.
Access Control: Users can list and mark as read only notifications where `notifications.user_id == current_user.id`.
---
3.8 `cms_articles`
CMS-managed Knowledge Base and FAQ articles with draft and published lifecycle support.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique article identifier
`slug`	`VARCHAR(220)`	No	`UNIQUE NOT NULL`, `CHECK (LENGTH(BTRIM(slug)) > 0)`	Unique URL slug
`title`	`VARCHAR(200)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(title)) > 0)`	Article headline
`category`	`VARCHAR(80)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(category)) > 0)`	Knowledge Base grouping category
`meta_description`	`VARCHAR(300)`	Yes	`NULL`	SEO / search snippet description
`summary`	`TEXT`	Yes	`NULL`	Short preview excerpt shown on KB cards
`body_markdown`	`TEXT`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(body_markdown)) > 0)`	Full Markdown article body
`is_published`	`BOOLEAN`	No	`NOT NULL DEFAULT FALSE`	`FALSE` = draft; `TRUE` = publicly visible
`published_at`	`TIMESTAMPTZ`	Yes	`NULL`	Timestamp when article was published (`NULL` for drafts)
`author_id`	`INTEGER`	Yes	`NULL REFERENCES users(id) ON DELETE SET NULL`	Admin user who authored the article
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Draft creation timestamp
`updated_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Last edit or publish timestamp
Workflow, Access & `published_at` Lifecycle Rules:
Only `admin` users can create, edit, publish/unpublish, or delete CMS articles.
Draft articles (`is_published = FALSE`) are strictly excluded from public `/api/v1/kb/*` endpoints (`404 Not Found` if queried by slug).
`published_at` Lifecycle Behavior:
When created as a draft (`is_published = FALSE`), `published_at` remains `NULL`.
When published (`is_published` transitions from `FALSE` to `TRUE`, or created directly with `is_published = TRUE`), `published_at` is set to `NOW()`.
Editing an already-published article updates `updated_at` while preserving its `published_at` timestamp.
When an article is unpublished (`is_published` transitions from `TRUE` back to `FALSE`), `published_at` is reset to `NULL` (and set to `NOW()` again if republished later).
Every article maintains a unique `slug`.
---
3.9 `audit_logs`
Immutable assignment audit trail recording ticket assignment and reassignment events.
Column	PostgreSQL Type	Nullable	Constraints & Default	Description
`id`	`SERIAL`	No	`PRIMARY KEY`	Unique audit record ID
`ticket_id`	`INTEGER`	No	`NOT NULL REFERENCES tickets(id) ON DELETE CASCADE`	Ticket whose assignment changed
`performed_by_id`	`INTEGER`	No	`NOT NULL REFERENCES users(id) ON DELETE RESTRICT`	User who performed the assignment
`old_assigned_agent_id`	`INTEGER`	Yes	`NULL REFERENCES users(id) ON DELETE SET NULL`	Previous assigned agent
`new_assigned_agent_id`	`INTEGER`	Yes	`NULL REFERENCES users(id) ON DELETE SET NULL`	Replacement assigned agent
`action_type`	`VARCHAR(80)`	No	`NOT NULL`, `CHECK (LENGTH(BTRIM(action_type)) > 0)`	Assignment audit action identifier
`created_at`	`TIMESTAMPTZ`	No	`NOT NULL DEFAULT NOW()`	Audit event timestamp
Audit Rules:
Assignment and reassignment changes must insert one audit row in the same transaction as the ticket update and notification.
Audit records are append-only and must not expose internal audit details to customer-facing APIs.
---
4. Database Integrity & Business Rules
4.1 Referential Integrity
Users (`users`): Referenced by `tickets.customer_id`, `tickets.assigned_agent_id`, `ticket_messages.author_id`, `attachments.uploaded_by`, `ticket_status_history.changed_by_id`, `notifications.user_id`, and `cms_articles.author_id`.
Categories (`ticket_categories`): Every ticket must reference a valid `category_id`.
Tickets (`tickets`): Every ticket must belong to an existing customer (`customer_id`) and category (`category_id`); optional `assigned_agent_id` must reference a valid user.
Messages (`ticket_messages`): Every message must reference an existing `ticket_id` and `author_id`.
Attachments (`attachments`): Every attachment must reference an existing `ticket_id` and `uploaded_by`; optional `message_id` must reference a message belonging to the same `ticket_id` via the composite foreign key `(message_id, ticket_id)` with `ON DELETE SET NULL (message_id)`.
Status History (`ticket_status_history`): Every history entry must reference an existing `ticket_id` and `changed_by_id`.
Notifications (`notifications`): Every notification must reference an existing recipient `user_id` and, when ticket-scoped (`ticket_id IS NOT NULL`), an existing `ticket_id`.
CMS Articles (`cms_articles`): Optional `author_id` references a valid user account.
4.2 Data Validation
Email addresses are trimmed, normalized to lowercase (`LOWER(BTRIM(email))`), and uniquely indexed case-insensitively.
Roles are constrained to `'customer'`, `'agent'`, `'admin'`.
Priorities are constrained to `'low'`, `'medium'`, `'high'`, `'urgent'`.
Statuses are constrained to `'open'`, `'in_progress'`, `'pending'`, `'resolved'`, `'closed'`.
Attachment sizes are constrained to `1 <= file_size_bytes <= 10485760` (`10 MB`) with validated MIME types and magic bytes.
All required text fields (`full_name`, `name`, `slug`, `subject`, `description`, `body`, `original_filename`, `storage_path`, `title`, `message`, `category`, `body_markdown`) reject empty or whitespace-only values via `CHECK (LENGTH(BTRIM(col)) > 0)` and Pydantic validation.
4.3 Ticket Business Rules & Status Transition Validation
Customers can create tickets (using active categories only) and read/reply only to tickets where `customer_id == current_user.id`.
Agents and admins can view and manage the authorized support queue (`GET /api/v1/agent/tickets`).
Customers cannot create or view internal notes (`is_internal_note = TRUE`).
Every ticket creation and status change writes an immutable row to `ticket_status_history`.
Status Transition Validation
```text
open        -> in_progress, pending
in_progress -> pending, resolved, open
pending     -> in_progress, resolved
resolved    -> closed, open, in_progress
closed      -> open, in_progress (agent/admin only)
```
All transitions must be validated by the FastAPI ticket service; disallowed transitions return `400 Bad Request` (`INVALID_STATUS_TRANSITION`).
Reopening a `closed` ticket requires `agent` or `admin` authorization.
Every valid transition must update `tickets.status` and insert its corresponding `ticket_status_history` record within the same atomic database transaction.
4.4 Role, Permission & Account Deactivation Rules
Public self-registration always creates `role = 'customer'` and `is_active = TRUE`.
Inactive accounts (`is_active = FALSE`) are blocked at login and on every authenticated JWT request (`403 Forbidden`).
Admin endpoints enforce guardrails preventing an admin from deactivating their own account or demoting the last active admin.
4.5 Audit Logging & Timestamp Management
All nine tables maintain `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`.
Mutable tables (`users`, `ticket_categories`, `tickets`, `ticket_messages`, `cms_articles`) maintain `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`.
SQLAlchemy `onupdate` vs. PostgreSQL Triggers: SQLAlchemy `onupdate=func.now()` automatically refreshes `updated_at` for all updates executed through the SQLAlchemy ORM, whereas PostgreSQL `BEFORE UPDATE` triggers are only required if updates are performed directly via external SQL clients outside the application. For this project, SQLAlchemy `onupdate=func.now()` is sufficient because all application data mutations execute through SQLAlchemy.
`ticket_status_history` preserves an immutable append-only transition trail.
Plaintext passwords are never stored in any table or audit record.
---
5. Indexing Strategy
Existing `PRIMARY KEY` and `UNIQUE` constraints (`ticket_categories.name`, `ticket_categories.slug`, `tickets.ticket_code`, `ticket_messages(id, ticket_id)`, `attachments.stored_filename`, `cms_articles.slug`) automatically create unique B-tree indexes in PostgreSQL and are not duplicated below.
Table	Index Name	Column(s) / Expression	Purpose
`users`	`uq_users_email_lower`	`UNIQUE (LOWER(email))`	Enforces case-insensitive email uniqueness and accelerates login lookups
`users`	`idx_users_role_active`	`(role, is_active)`	Speeds up admin user filtering and active agent assignment lookups
`ticket_categories`	`idx_ticket_categories_active`	`(is_active)`	Fast retrieval of active categories for public/customer dropdowns
`tickets`	`idx_tickets_customer_created`	`(customer_id, created_at DESC)`	Optimizes `GET /api/v1/tickets/my` sorted newest-first
`tickets`	`idx_tickets_agent_status`	`(assigned_agent_id, status)`	Optimizes agent workload views ("My Assigned Tickets")
`tickets`	`idx_tickets_queue_filter`	`(status, priority, category_id, created_at DESC)`	Accelerates multi-filter triage queries in `/api/v1/agent/tickets`
`ticket_messages`	`idx_ticket_messages_ticket_created`	`(ticket_id, created_at ASC)`	Loads chronological conversation threads efficiently
`attachments`	`idx_attachments_ticket_id`	`(ticket_id)`	Retrieves all attachments for a ticket detail view
`attachments`	`idx_attachments_message_id`	`(message_id)`	Associates attachments with individual thread replies
`ticket_status_history`	`idx_status_history_ticket_created`	`(ticket_id, created_at ASC)`	Renders chronological audit timelines on ticket detail pages
`notifications`	`idx_notifications_user_unread_created`	`(user_id, is_read, created_at DESC)`	Powers unread badge counts and sorted dropdown feeds
`cms_articles`	`idx_cms_articles_published_category`	`(is_published, category, updated_at DESC)`	Accelerates public Knowledge Base listing and category filtering
`audit_logs`	`idx_audit_logs_ticket_created`	`(ticket_id, created_at DESC)`	Loads assignment history for a ticket
`audit_logs`	`idx_audit_logs_performed_by`	`(performed_by_id, created_at DESC)`	Speeds audit filtering by the acting user
---
6. Deletion Policies
Parent -> Child Relationship	Foreign Key Column	`ON DELETE` Policy	Rationale
`tickets` -> `ticket_messages`	`ticket_messages.ticket_id`	`CASCADE`	Removing a ticket cleans up its conversation thread
`tickets` -> `attachments`	`attachments.ticket_id`	`CASCADE`	Removing a ticket cleans up attachment metadata (paired with post-commit physical file cleanup)
`tickets` -> `ticket_status_history`	`ticket_status_history.ticket_id`	`CASCADE`	Audit history belongs exclusively to the lifecycle of its parent ticket
`tickets` -> `notifications`	`notifications.ticket_id`	`CASCADE`	Ticket-specific notifications are removed if the parent ticket is deleted
`ticket_messages` -> `attachments`	`(attachments.message_id, attachments.ticket_id)`	`SET NULL (message_id)`	Deleting a single message clears only `message_id` while retaining the attachment on the parent ticket
`users` (Customer) -> `tickets`	`tickets.customer_id`	`RESTRICT`	Prevents silent deletion of customer support history; use `users.is_active = FALSE` deactivation instead
`users` (Author/Actor) -> `ticket_messages`, `attachments`, `ticket_status_history`	`author_id`, `uploaded_by`, `changed_by_id`	`RESTRICT`	Preserves attribution integrity across messages, uploads, and audit trails; deactivate users instead
`users` (Agent) -> `tickets`	`tickets.assigned_agent_id`	`SET NULL`	If an agent record is removed, tickets return to unassigned (`NULL`) rather than being deleted
`users` (Recipient) -> `notifications`	`notifications.user_id`	`CASCADE`	User-specific notification inbox rows belong solely to that recipient
`ticket_categories` -> `tickets`	`tickets.category_id`	`RESTRICT`	Blocks deleting categories referenced by existing tickets; deactivate via `is_active = FALSE`
`users` (CMS Author) -> `cms_articles`	`cms_articles.author_id`	`SET NULL`	Published Knowledge Base articles remain available even if the authoring admin account is removed
`tickets` -> `audit_logs`	`audit_logs.ticket_id`	`CASCADE`	Assignment audit rows belong to their ticket lifecycle
`users` (Actor) -> `audit_logs`	`audit_logs.performed_by_id`	`RESTRICT`	Preserves audit attribution; deactivate users instead
`users` (Assigned Agent) -> `audit_logs`	`audit_logs.old_assigned_agent_id`, `audit_logs.new_assigned_agent_id`	`SET NULL`	Preserves audit rows when an assigned user account is removed

No additional database migration is required for the Phase 9 closure endpoints.
They use the existing `attachments`, `users`, `tickets`, `ticket_categories`, and `cms_articles` tables.
---
7. Database Migration Strategy (Alembic + SQLAlchemy)
Declarative Models (`backend/app/models/`): Define all nine tables using SQLAlchemy 2.0 `DeclarativeBase` with explicit `CheckConstraint`, `ForeignKey(..., ondelete=...)`, `UniqueConstraint`, `Index`, `server_default=func.now()`, and `onupdate=func.now()`.
Alembic Configuration (`backend/alembic/env.py`): Import all model modules into `app.models.__init__` so `target_metadata = Base.metadata` captures every table, index, and constraint during `alembic revision --autogenerate`.
Migration Hygiene:
Always inspect autogenerated migrations in `backend/alembic/versions/` to verify functional indexes (`uq_users_email_lower`), composite foreign keys (`fk_attachments_message_ticket` with `ON DELETE SET NULL (message_id)`), and `CHECK` constraints are explicitly included in `upgrade()` and `downgrade()`.
Never modify an already-applied migration file; create a new incremental revision for any schema change.
Deterministic Seeding (`backend/seed.py`): Run an idempotent seed script after `alembic upgrade head` to populate default `admin`, `agent`, and `customer` users, active `ticket_categories`, and initial published `cms_articles`.