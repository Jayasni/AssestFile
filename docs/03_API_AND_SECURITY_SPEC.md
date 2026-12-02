03. REST API Specification & Security Controls
1. API Overview
The Customer Support Portal exposes a RESTful API using FastAPI.
Base URL: `/api/v1`
Backend: Python + FastAPI
Validation: Pydantic v2
Authentication: JWT Bearer Token (`Authorization: Bearer <access_token>`)
Database: PostgreSQL
ORM: SQLAlchemy
Migrations: Alembic
Content Type: `application/json` (except `multipart/form-data` uploads and binary file downloads)
1.1 API Design Standards
Use RESTful resource-based endpoints.
Use appropriate HTTP methods: `GET`, `POST`, `PATCH`, `PUT`, `DELETE`.
Use JSON for request and response bodies unless handling files.
Use consistent HTTP status codes and a unified error response envelope.
Validate all incoming data using Pydantic v2 schemas.
Apply authentication and role-based authorization to protected endpoints.
Never expose password hashes, JWT secrets, internal storage paths, or internal notes to customers.
Use pagination for endpoints that return potentially large collections.
Store and return all timestamps in ISO 8601 format (UTC).
1.2 User Roles & Responsibilities
Role	Responsibilities & Permissions
`customer`	Register, log in, create tickets, view own tickets, reply publicly to own tickets, upload/download attachments on own tickets, read own notifications, and browse/search published Knowledge Base articles.
`agent`	Access support queue, view/filter tickets, assign/reassign tickets, update ticket status and priority, post public replies or internal notes, upload/download attachments, and read own notifications.
`admin`	Full administrative access: manage users (`role` and `is_active`), manage ticket categories, manage CMS/FAQ articles (`create`, `edit`, `publish`, `unpublish`, `delete`), view/manage tickets and queues, and read own notifications.
2. Security Architecture & Controls
2.1 JWT Authentication & Session Enforcement
Password Hashing
Hash all passwords using `bcrypt` (cost factor `12`) before persisting to PostgreSQL.
Never store, log, or return plaintext passwords.
Never include `password_hash` in any API response schema.
JWT Token Structure
Signing Algorithm: `HS256`
Signing Secret: `JWT_SECRET` loaded from environment variables (never hardcoded or committed to source control).
Expiration: `60` minutes (`exp`).
Required Claims:
`sub`: stringified user ID (`"1"`).
`role`: authoritative role (`"customer"`, `"agent"`, or `"admin"`).
`exp`: token expiration timestamp.
Example JWT payload:
```
{
  "sub": "1",
  "role": "customer",
  "exp": 1790000000
}

```
Active Account & Role Verification
On every authenticated request, the `get_current_user` dependency must:
Extract the Bearer token from the `Authorization` header.
Verify the JWT signature and expiration (`exp`).
Parse the user ID from `sub`.
Query the user record from PostgreSQL.
Verify that the user exists and `is_active == True`. Deactivated users receive `403 Forbidden` (`ACCOUNT_DEACTIVATED`), even if their token has not expired.
Use the current database `role` as the authoritative role so role updates take effect immediately.
Token Logout
Access tokens are stateless and expire after 60 minutes. Logout clears token storage on the client; optional server-side token revocation/denylisting is an enhancement outside the core MVP.
2.2 Role-Based Access Control (RBAC)
Self-Registration Protection
`POST /api/v1/auth/register` accepts only `email`, `full_name`, and `password` using a Pydantic v2 schema with `extra="forbid"`.
Any unexpected fields—including `role` or `is_active`—are rejected.
The backend always assigns `role = "customer"` and `is_active = True` regardless of incoming payload fields.
Role Guards
Protected routes enforce authorization via FastAPI dependencies such as `require_roles("agent", "admin")` and `require_roles("admin")`.
Unauthorized roles receive `403 Forbidden` (`INSUFFICIENT_PERMISSIONS`).
Ticket Ownership Validation
For `customer` requests, the backend verifies `ticket.customer_id == current_user.id` across ticket details, ticket messages, ticket history, ticket attachments, and attachment downloads.
Customers cannot read, modify, or download resources belonging to another customer.
Internal Note Visibility
Only `agent` and `admin` users can create messages with `is_internal_note = true`.
Customers cannot set `is_internal_note = true` (`403 Forbidden`).
Messages with `is_internal_note == true` must never be returned to customers (filtered at the query/serialization layer).
Internal notes must never trigger customer-facing notifications.
2.3 Login Rate Limiting
`POST /api/v1/auth/login` enforces a sliding-window rate limiter on failed login attempts:
Rule	Value
Maximum failed attempts	`5`
Time window	`60` seconds
Rate-limit key	Client IP + normalized lowercase email
Exceeded response	`429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`)
Retry header	`Retry-After` (remaining lockout duration in seconds)
Only failed authentication attempts count toward the limit.
Error responses must not reveal whether an email address exists in the database.
Rate Limiter Implementation
Use Redis or another shared atomic storage mechanism for rate-limit counters in production.
Do not rely only on in-memory dictionaries because multiple FastAPI workers may maintain separate counters.
Normalize email addresses before generating the rate-limit key.
Expired rate-limit entries must be cleaned up automatically.
Return the `Retry-After` header with the remaining lockout duration.
2.4 Strict Input Validation
All request schemas must use Pydantic v2 with strict validation rules:
`extra="forbid"` on request schemas to reject unknown fields.
`EmailStr` for email validation and lowercase normalization.
Explicit string length constraints for names, subjects, descriptions, messages, summaries, and Markdown bodies.
Enum validation for `role`, `status`, `priority`, and notification `type`.
Positive integer validation (`>= 1`) for IDs, `page`, and `limit` (`limit <= 100`).
Slug format validation (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) for categories and CMS articles.
Rejection of empty or whitespace-only required strings.
Server-side validation of uploaded file extensions, MIME types, file size, and binary signatures.
2.5 Secure File Upload & Download (MVP File Storage)
MVP Storage Strategy
For the MVP, store attachments in a private backend upload directory (default: `backend/uploads/`).
The directory must not be publicly served or directly accessible from the frontend.
PostgreSQL stores attachment metadata and the relative `storage_path`.
Configuration
`UPLOAD_DIR`: `backend/uploads/` (configurable through environment variables).
`MAX_UPLOAD_BYTES`: `10485760` (`10 MB` per file).
Create the upload directory at application startup if it does not exist, apply restricted filesystem permissions, and exclude uploaded files and `.env` secrets from Git.
Maximum File Size
Maximum attachment size: 10 MB (`10,485,760` bytes) per file.
Enforce the limit while reading/streaming the upload before permanent storage. Oversized files return `413 Payload Too Large` (`FILE_TOO_LARGE`). Empty (`0`-byte) files return `400 Bad Request` (`VALIDATION_ERROR`).
Allowed File Types & Content Validation
Do not trust client-supplied filenames or MIME headers alone. Validate actual file bytes for PDF, PNG, JPG, JPEG, DOCX, and TXT:
Extension	MIME Type (`mime_type`)	Signature / Content Validation
`.pdf`	`application/pdf`	Starts with `%PDF-`
`.png`	`image/png`	Starts with `89 50 4E 47 0D 0A 1A 0A`
`.jpg`, `.jpeg`	`image/jpeg`	Starts with `FF D8 FF`
`.docx`	`application/vnd.openxmlformats-officedocument.wordprocessingml.document`	ZIP signature `50 4B 03 04` (`PK..`) plus valid DOCX XML package structure
`.txt`	`text/plain`	Valid UTF-8 text without null (`\x00`) bytes
Upload Workflow (`POST /api/v1/tickets/{id}/attachments`)
Authenticate the user, verify the ticket exists, verify ticket ownership or `agent`/`admin` permission, and verify an optional `message_id` belongs to the same ticket.
Read at most `MAX_UPLOAD_BYTES + 1` bytes. Reject empty (`0`-byte) files with `400 Bad Request` (`VALIDATION_ERROR`) and files larger than `10 MB` with `413 Payload Too Large` (`FILE_TOO_LARGE`).
Validate the file extension, client-declared content_type,
and actual file signature/content. Store the validated MIME
type as mime_type in PostgreSQL.reject mismatches with `400 Bad Request` (`INVALID_FILE_TYPE`).
Sanitize `original_filename` with `os.path.basename`. Generate a UUID4 `stored_filename` (`<uuid4>.<ext>`) and save beneath a ticket-specific directory, such as `backend/uploads/tickets/{ticket_id}/{uuid4}.{ext}`.
Prevent path traversal and filename collisions. Save a relative `storage_path` in PostgreSQL along with `original_filename`, `stored_filename`, `mime_type`, and `file_size_bytes`. Never expose `storage_path` or `stored_filename` in API responses.
Download Workflow (`GET /api/v1/attachments/{id}/download`)
Authenticate the user, verify the attachment and parent ticket exist, and verify the requester is the ticket owner or an authorized `agent`/`admin`.
Resolve `storage_path` safely beneath `UPLOAD_DIR`; reject paths that escape the configured directory. Return `404 Not Found` if the file is missing on disk. Stream the file with `Content-Disposition: attachment; filename="<sanitized_name>"` and `X-Content-Type-Options: nosniff`.
Storage Security & Failure Handling
Keep the upload directory outside publicly served frontend/static directories. Never return direct filesystem paths in API responses.
Validate files before permanent storage and use generated UUID filenames.
If saving the file fails, do not create an attachment database record.
If PostgreSQL persistence fails after the file is saved, delete the saved file. If cleanup fails, log the relative `storage_path` for administrative recovery.
Clean up temporary buffers/files after processing, regardless of success or failure.
Download Filename Security
Sanitize the original filename before including it in the `Content-Disposition` header.
Prevent CRLF/header injection and unsafe filename characters.
Set `X-Content-Type-Options: nosniff` on download responses.
2.6 Additional Security Controls
Enforce HTTPS in production environments.
Store `JWT_SECRET`, `DATABASE_URL`, `UPLOAD_DIR`, and `MAX_UPLOAD_BYTES` in environment variables; never commit `.env` files or secrets to Git.
Configure CORS with an explicit allow-list of trusted frontend origins.
Use SQLAlchemy ORM/parameterized queries to prevent SQL injection.
Sanitize/safely render Knowledge Base Markdown in React to prevent stored XSS.
Enforce least-privilege access to PostgreSQL and the backend upload directory.
Audit ticket status changes, assignments, and admin actions without logging passwords, tokens, or secrets.
Prevent an admin from deactivating their own account or demoting/deactivating the last active `admin`.
3. Standardized HTTP Error Response
3.1 Error Response Format
All error responses return a uniform JSON envelope:
```
{
  "error": {
    "code": "FORBIDDEN_RESOURCE",
    "message": "You do not have permission to access this ticket.",
    "details": null
  }
}

```
3.2 HTTP Status Codes
HTTP Status	Error Code	Trigger Condition
`400 Bad Request`	`VALIDATION_ERROR` / `INVALID_FILE_TYPE`	Invalid business input, inactive category selection, empty (`0`-byte) upload, or unsupported/mismatched file content
`401 Unauthorized`	`INVALID_CREDENTIALS` / `TOKEN_INVALID` / `TOKEN_EXPIRED`	Failed login, missing/malformed token, or expired JWT
`403 Forbidden`	`INSUFFICIENT_PERMISSIONS` / `ACCOUNT_DEACTIVATED`	Unauthorized role, non-owner resource access, internal-note attempt by customer, or inactive account
`404 Not Found`	`RESOURCE_NOT_FOUND`	Ticket, category, message, attachment, notification, or CMS article not found (or draft article on public KB)
`409 Conflict`	`DUPLICATE_RESOURCE` / `INVALID_STATE_TRANSITION`	Duplicate email/slug/category name, invalid ticket status transition, or last-admin/self-lockout guard
`413 Payload Too Large`	`FILE_TOO_LARGE`	Uploaded attachment exceeds `10,485,760` bytes (`10 MB`)
`422 Unprocessable Entity`	`SCHEMA_VALIDATION_ERROR`	Pydantic v2 schema or parameter validation failure
`429 Too Many Requests`	`RATE_LIMIT_EXCEEDED`	Login failed attempt threshold (`5` per `60s`) exceeded
`500 Internal Server Error`	`INTERNAL_SERVER_ERROR`	Unexpected unhandled server error (no stack traces or SQL details exposed)
3.3 Standardized FastAPI Validation Errors
FastAPI's default `RequestValidationError` response must be handled through a centralized exception handler.
Convert validation errors into the standard API error envelope:
```
{
  "error": {
    "code": "SCHEMA_VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address."
      }
    ]
  }
}

```
All validation errors must follow the same response structure, including invalid request bodies, path parameters, and query parameters.
4. Complete REST API Endpoint Reference
4.1 Authentication API (`/api/v1/auth`)
Method	Endpoint	Access	Request Body	Response
`POST`	`/api/v1/auth/register`	Public	`{email, full_name, password}`	`201 Created` (customer user object without `password_hash`)
`POST`	`/api/v1/auth/login`	Public (rate-limited)	`{email, password}`	`200 OK` (`{access_token, token_type, user}`)
`GET`	`/api/v1/auth/me`	Authenticated (`is_active=True`)	None	`200 OK` (current authenticated user profile)
4.2 Ticket Categories API (`/api/v1/categories` & `/api/v1/admin/categories`)
Method	Endpoint	Access	Request Body	Response
`GET`	`/api/v1/categories`	Public	None	`200 OK` (list of active categories)
`GET`	`/api/v1/admin/categories`	`admin`	None	`200 OK` (list of active and inactive categories)
`POST`	`/api/v1/admin/categories`	`admin`	`{name, slug?, description?}`	`201 Created`
`PATCH`	`/api/v1/admin/categories/{id}`	`admin`	`{name?, slug?, description?, is_active?}`	`200 OK`
Public category endpoints return only active categories (`is_active = true`).
New tickets cannot reference an inactive category (`400 Bad Request`). Deactivating a category preserves existing tickets linked to it.
4.3 Customer & Shared Tickets API (`/api/v1/tickets`)
Method	Endpoint	Access	Request / Query	Response
`POST`	`/api/v1/tickets`	`customer`	`{subject, description, category_id, priority?}`	`201 Created`

`GET`	`/api/v1/tickets/my`	`customer`	`?status=&category_id=&q=&page=&limit=`	`200 OK` (paginated tickets owned by user)
`GET`	`/api/v1/tickets/{id}`	Owner, `agent`, `admin`	Path `id`	`200 OK` (ticket details + visible messages + attachments)
`POST`	`/api/v1/tickets/{id}/messages`	Owner, `agent`, `admin`	`{body, is_internal_note?}`	`201 Created`
`GET`	`/api/v1/tickets/{id}/history`	Owner, `agent`, `admin`	Path `id`	`200 OK` (status transition audit log)
When a customer creates a ticket, `customer_id` is set from the authenticated user, `status` is initialized to `open`, `ticket_code` is generated server-side, and an initial `ticket_status_history` row (`old_status = NULL`, `new_status = 'open'`) is written in the same transaction.
Customers cannot create internal notes (`is_internal_note = true` is rejected for customers) and never receive internal notes in ticket/message responses.
Message Notification Rules
When a customer sends a public reply, notify the assigned agent.
When an agent or admin sends a public reply, notify the customer.
Internal notes never generate customer-facing notifications.
If no agent is assigned, do not create an agent-specific notification.
Notification creation must occur in the same database transaction as message creation.
4.4 Agent Ticket Queue & Management API (`/api/v1/agent/tickets`)
Method	Endpoint	Access	Request / Query	Response
`GET`	`/api/v1/agent/tickets`	`agent`, `admin`	`?status=&priority=&category_id=&assigned=&assigned_to_me=&q=&page=&limit=`	`200 OK` (paginated queue tickets; `assigned_to_me=true` limits results to the current authenticated staff user)
`PATCH`	`/api/v1/agent/tickets/{id}`	`agent`, `admin`	`{status?, priority?, assigned_agent_id?, note?}`	`200 OK` (updated ticket)
Allowed ticket status transitions:
Current Status	Allowed Next Statuses
`open`	`in_progress`, `pending`
`in_progress`	`pending`, `resolved`, `open`
`pending`	`in_progress`, `resolved`
`resolved`	`closed`, `open`, `in_progress`
`closed`	`open`, `in_progress` (`agent` or `admin` only)
Invalid status transitions return `409 Conflict` (`INVALID_STATE_TRANSITION`).
Assigned agents must be active `agent` or `admin` accounts; status changes and `ticket_status_history` rows commit atomically.
Ticket Assignment Notifications
When a ticket is assigned or reassigned, create a `ticket_assigned` notification for the newly assigned active agent.
When a ticket is unassigned, do not create an assignment notification.
Assignment changes must be recorded in the `audit_logs` table (see Section 6.2).
Ticket assignment updates, `audit_logs` insertion, and notification creation must execute within one atomic database transaction.
Do not send duplicate notifications when the assigned agent has not changed.
4.5 Secure Attachments API (`/api/v1/attachments` & `/api/v1/tickets/{id}/attachments`)
Method	Endpoint	Access	Request	Response
`POST`	`/api/v1/tickets/{id}/attachments`	Owner, `agent`, `admin`	`multipart/form-data` (`file`, optional `message_id`)	`201 Created` (`{id, original_filename, mime_type, file_size_bytes}`)
`GET`	`/api/v1/attachments/{id}/download`	Owner, `agent`, `admin`	Path `id`	`200 OK` (binary stream from private MVP upload directory with `Content-Disposition: attachment`)
If `message_id` is provided, verify that the message belongs to the same `ticket_id`.
4.6 Notifications API (`/api/v1/notifications`)
Method	Endpoint	Access	Request / Query	Response
`GET`	`/api/v1/notifications`	Authenticated (`is_active=True`)	`?unread_only=false&page=&limit=`	`200 OK` (`{unread_count, items, pagination}`)
`PATCH`	`/api/v1/notifications/{id}/read`	Notification recipient	Path `id`	`200 OK` (updated notification)
`POST`	`/api/v1/notifications/read-all`	Authenticated (`is_active=True`)	None	`200 OK` (updated count)
`GET`	`/api/v1/tickets/{ticket_id}/attachments`	Owner, `agent`, `admin`	Path `ticket_id`	`200 OK` (attachment metadata list)
`GET`	`/api/v1/dashboard/customer`	`customer`	None	`200 OK` (`total_tickets`, `open`, `in_progress`, `resolved`)
`GET`	`/api/v1/dashboard/agent`	`agent`, `admin`	None	`200 OK` (`total_tickets`, `assigned`, `open`, `resolved`)
`GET`	`/api/v1/admin/dashboard`	`admin`	None	`200 OK` (`users`, `agents`, `tickets`, `categories`, `articles`, `published_articles`)
`GET`	`/api/v1/agent/agents/active`	`agent`, `admin`	None	`200 OK` (active agent/admin staff metadata)
4.7 Knowledge Base API (`/api/v1/kb`)
Method	Endpoint	Access	Request / Query	Response
`GET`	`/api/v1/kb/articles`	Public	`?q=&category=&page=&limit=`	`200 OK` (published articles only)
`GET`	`/api/v1/kb/categories`	Public	None	`200 OK` (distinct categories from published articles only; independent of ticket categories)
`GET`	`/api/v1/kb/articles/{slug}`	Public	Path `slug`	`200 OK` (full published article; `404` if draft or missing)
4.8 Admin CMS API (`/api/v1/admin/cms/articles`)
Method	Endpoint	Access	Request / Query	Response
`GET`	`/api/v1/admin/cms/articles`	`admin`	`?q=&category=&is_published=&page=&limit=`	`200 OK` (draft and published articles; optional case-insensitive category filter)
`POST`	`/api/v1/admin/cms/articles`	`admin`	`{title, slug, category, summary?, meta_description?, body_markdown, is_published}`	`201 Created`
`PUT`	`/api/v1/admin/cms/articles/{id}`	`admin`	`{title, slug, category, summary?, meta_description?, body_markdown, is_published}`	`200 OK`
`DELETE`	`/api/v1/admin/cms/articles/{id}`	`admin`	Path `id`	`204 No Content`
Publishing sets `published_at` if null; editing a published article preserves `published_at`; unpublishing clears `published_at` to `NULL`; republishing sets `published_at` to the new publication timestamp.
4.9 Admin User Management API (`/api/v1/admin/users`)
Method	Endpoint	Access	Request / Query	Response
`GET`	`/api/v1/admin/users`	`admin`	`?role=&is_active=&q=&page=&limit=`	`200 OK` (paginated user list)
`PATCH`	`/api/v1/admin/users/{id}/role`	`admin`	`{role}` (`customer`	`agent`
`PATCH`	`/api/v1/admin/users/{id}/status`	`admin`	`{is_active}` (`boolean`)	`200 OK` (updated user)
Admins cannot modify their own `role` or `is_active` state, and the system blocks demoting or deactivating the last active `admin`.
Agent Deactivation and Role Change
When an agent is deactivated or their role changes from `agent`/`admin` to `customer`:
Check whether the user has open or active assigned tickets.
Prevent the account change until those tickets are reassigned or unassigned, or implement an explicit administrative reassignment workflow.
Perform the account update and any ticket reassignment within a consistent transaction.
Notify the replacement agent when tickets are reassigned.
Preserve existing ticket history and audit records.
5. Pagination, Filtering & Sorting Standards
Query Parameters: `page` (default `1`, min `1`), `limit` (default `20`, min `1`, max `100`), plus resource-specific filters (`q`, `status`, `priority`, `category_id`, `role`, `is_active`, `unread_only`, `is_published`, `assigned`).
Response Shape:
```
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "total_pages": 3
  }
}

```
Apply filtering and deterministic sorting (`created_at DESC, id DESC`) at the database query level and scope results strictly to the caller's authorization boundaries.
6. Database Transaction & Audit Requirements
Execute multi-record mutations inside a single database transaction with rollback on failure:
Ticket creation + initial `ticket_status_history` entry.
Ticket status update + `ticket_status_history` entry + customer notification (when applicable).
Ticket assignment/reassignment + `audit_logs` insertion + `ticket_assigned` notification (when assigned agent changes).
Ticket message creation + recipient notifications (excluding customer notifications for internal notes).
CMS article creation/update and `published_at` / `updated_at` state transitions.
Admin user role/status updates and any associated ticket reassignments.
Keep `ticket_status_history` and `audit_logs` append-only and never expose internal staff notes or internal audit details to unauthorized customers.
6.1 File Storage and Database Consistency (MVP)
The filesystem and PostgreSQL cannot participate in one atomic transaction. Therefore:
Validate the uploaded file (non-empty, `<= 10 MB`, allowed format `PDF`, `PNG`, `JPG`, `JPEG`, `DOCX`, `TXT`, and matching signature/content).
Generate a UUID-based filename and save the file beneath the configured private `UPLOAD_DIR`.
Create the attachment metadata record in PostgreSQL using a relative `storage_path`.
If the PostgreSQL transaction fails, delete the newly saved file.
If cleanup fails, log the relative `storage_path` for administrative recovery.
Never return a successful attachment response unless both file storage and the database record succeed.
6.2 Assignment Audit Storage
Ticket assignment and reassignment events must be recorded in the `audit_logs` table, including:
`ticket_id`
`performed_by_id`
`old_assigned_agent_id`
`new_assigned_agent_id`
`action_type`
`created_at`
Assignment audit records must be immutable and retained for administrative review.
7. API Testing & Security Validation
Use `pytest` and FastAPI `TestClient` (with an isolated temporary `UPLOAD_DIR` test fixture) to verify:
7.1 Authentication Tests
Customer registration succeeds with `201` and defaults to `role="customer"`, `is_active=True`.
Duplicate email registration returns `409 Conflict` (`DUPLICATE_RESOURCE`).
Valid login returns `200` with JWT; invalid credentials return `401 Unauthorized` (`INVALID_CREDENTIALS`) without leaking account existence.
Missing, malformed, or expired JWTs return `401 Unauthorized`.
Deactivated accounts (`is_active=False`) receive `403 Forbidden` (`ACCOUNT_DEACTIVATED`) on protected routes.
Registration payloads attempting to pass `role` or `is_active` are rejected (`422 Unprocessable Entity` with `extra="forbid"`).
Login rate limiting blocks the sixth failed attempt within the 60-second sliding window and returns `429 Too Many Requests` with the `Retry-After` header.
7.2 Authorization Tests
Customers receive `403 Forbidden` on agent and admin endpoints.
Agents receive `403 Forbidden` on admin-only endpoints.
Customers receive `403 Forbidden` when accessing another customer's ticket, messages, history, attachments, or downloads.
Customers cannot create internal notes (`403 Forbidden`) and never see `is_internal_note=True` messages.
Users cannot read or mark as read notifications belonging to other users.
7.3 Ticket Workflow Tests
Customers can create tickets with `status="open"` and an initial `ticket_status_history` record (`old_status=None, new_status="open"`).
Valid status transitions update the ticket and append a `ticket_status_history` row; invalid transitions return `409 Conflict`.
Public agent replies and status changes trigger appropriate notifications; internal notes do not notify customers.
7.4 File Security & Storage Tests
Valid `.pdf`, `.png`, `.jpg`, `.jpeg`, `.docx`, and `.txt` uploads (`<= 10 MB`) succeed (`201`) and store metadata plus relative `storage_path` in PostgreSQL.
Empty (`0`-byte) files return `400 Bad Request` (`VALIDATION_ERROR`).
Unsupported or mismatched file content returns `400 Bad Request` (`INVALID_FILE_TYPE`).
Files exceeding `10 MB` return `413 Payload Too Large` (`FILE_TOO_LARGE`).
Path-traversal filenames are sanitized and files are stored with UUID-based names inside the private upload directory.
Unauthorized downloads are rejected (`403` or `401`). Authorized downloads stream from backend storage with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
7.5 Admin & CMS Tests
Admins can create/update/toggle categories (`GET /api/v1/categories` returns only active categories).
Admins can update user roles and `is_active` status, while self-modification and last-admin demotion/deactivation are blocked.
Admins can create, edit, publish, unpublish, and delete CMS articles; public `/api/v1/kb` endpoints never return draft articles (`404` on draft slug lookup); duplicate slugs return `409 Conflict`.
7.6 Additional Security and Reliability Tests
Rate limiting works consistently across multiple backend workers.
Expired rate-limit entries are cleaned up.
FastAPI validation errors use the standardized JSON error envelope.
Failed attachment database persistence removes the saved physical file.
Failed file storage does not create an attachment database record.
Unsafe filenames cannot inject HTTP response headers.
Agent deactivation checks assigned tickets.
Agent role demotion checks assigned tickets.
Ticket reassignment creates a notification for the replacement agent.
Reassigning a ticket to the same agent does not generate duplicate notifications.
Customer public replies notify the assigned agent.
Agent/admin public replies notify the customer.
Customer replies with no assigned agent do not create agent-specific notifications.
Ticket assignment changes create an `audit_logs` record.
The audit record contains the correct old and new assigned agent IDs and performing user ID.
8. API Implementation Checklist
[ ] JWT authentication (`HS256`, 60-minute expiry) and `bcrypt` (cost 12) password hashing implemented.
[ ] `get_current_user` enforces active account (`is_active == True`) and current DB `role` on every protected request.
[ ] Self-registration blocks privileged fields (`extra="forbid"`) and assigns `role="customer"`.
[ ] RBAC guards and ticket ownership checks enforced across tickets, messages, history, attachments, and downloads.
[ ] Internal notes restricted to `agent`/`admin`, hidden from customers, and excluded from customer notifications.
[ ] Shared/atomic login rate limiting (`5` failed attempts / `60s`, `Retry-After`, `429`) configured.
[ ] Centralized error handler returns standard JSON error envelope (including `422` `RequestValidationError`).
[ ] Upload validation enforces a `10 MB` cap (`413`), rejects `0`-byte files (`400 VALIDATION_ERROR`), validates allowed formats (`PDF`, `PNG`, `JPG`, `JPEG`, `DOCX`, `TXT`) and signatures (`400 INVALID_FILE_TYPE`), stores files in the private `backend/uploads/` directory using UUID filenames, saves relative `storage_path` metadata in PostgreSQL, handles file/DB cleanup on failure, and sets safe `Content-Disposition` + `X-Content-Type-Options: nosniff` headers on downloads.
[ ] Atomic transactions wrap ticket creation, status transitions/history, assignment `audit_logs` + notifications, public message notifications, CMS `published_at` rules, and admin user changes (including active assigned-ticket checks on agent deactivation/demotion).
[ ] Pagination (`page`, `limit <= 100`), filtering, and `pytest` suites pass, with OpenAPI docs available at `/docs`.
9. Final API Security Principles
Authentication verifies who the user is.
Authorization determines what the user can access.
Customers can access only their own tickets and notifications.
Agents manage support tickets but cannot perform admin-only operations.
Admins manage users, categories, CMS content, and ticket administration.
Internal notes remain private to support staff.
Uploaded files are validated and stored securely in the private MVP backend upload directory; PostgreSQL stores attachment metadata and relative storage paths.
All important ticket changes are recorded in the audit history.
Sensitive information is never exposed through API responses or logs.
All important operations are validated and protected by backend security controls.
Document Status: Finalized REST API and Security Specification.
Next Document: `04_STEP_BY_STEP_BUILD_PHASES.md`