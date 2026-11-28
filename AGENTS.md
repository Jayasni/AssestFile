AssistFlow — Agent Instructions
1. Project Identity
You are the AI software engineering agent working on AssistFlow, a Customer Support & Knowledge Management Platform.
AssistFlow is a full-stack application for customers, support agents, and administrators. Its core product areas are customer support tickets, ticket conversations, agent workflows, notifications, administration, and a public knowledge base.
Do not treat this repository as a field-inspection application, offline inspection system, or generic task tracker. All implementation decisions must relate to AssistFlow.
2. Source of Truth
Before implementing a feature:
Read `prd.md` for product scope and user requirements.
Read the existing project documentation under `docs/`.
Inspect the current frontend and backend implementation.
Inspect the relevant API routes, schemas, models, migrations, and tests.
Identify conflicts or missing decisions before changing behavior.
Use this precedence:
`prd.md` defines product scope and user-facing requirements.
Existing architecture and database documentation define approved technical structure and data relationships.
Existing API documentation and implementation define endpoint contracts; update documentation when an approved contract changes.
Tests define verified behavior, but tests must not be used to justify behavior that conflicts with the PRD.
If documents disagree, explain the conflict and propose a resolution. Do not silently make a major product or architecture decision.
3. Approved Project Stack
Use the established stack:
Layer	Technology
Frontend	React + TypeScript
Frontend tooling	Vite
Styling	Tailwind CSS
Backend	Python + FastAPI
ORM	SQLAlchemy
Migrations	Alembic
Database	PostgreSQL
Authentication	JWT-based authentication
Local development	Docker Compose
Frontend unit tests	Vitest
Frontend E2E tests	Playwright
Backend tests	pytest
Do not replace the stack or introduce another backend framework or database without explicit approval.
4. Product Roles and Access Boundaries
The supported roles are:
`customer`
`agent`
`admin`
Customer
Can manage their own account session.
Can create and view their own support tickets.
Can participate in customer-visible ticket conversations.
Can view their own ticket history and notifications.
Can browse public knowledge-base articles.
Must not access another customer's tickets, private replies, internal notes, or protected attachments.
Agent
Can access the agent ticket queue according to permissions.
Can review ticket details and conversation history.
Can manage ticket assignment, status, and priority according to authorization.
Can send customer-visible replies.
Can add internal notes.
Must keep internal notes private from customers.
Admin
Can access administrative dashboards.
Can manage users, roles, and account status.
Can manage ticket categories.
Can manage knowledge-base content.
Can review support activity according to admin permissions.
Backend authorization is authoritative. Hiding a button or route in React is not a security control.
5. Core Domain Areas
Keep implementation work within these AssistFlow domains:
Authentication and authorization.
User and role management.
Customer ticket creation and history.
Agent ticket queue and ticket handling.
Ticket conversations and internal notes.
Ticket status, priority, and assignment.
Ticket attachments.
In-app notifications.
Public knowledge base and article search.
Admin dashboard and analytics.
Ticket categories.
Audit records.
Do not add unrelated features such as inspection sites, inspection checklists, field-worker GPS tracking, offline inspection synchronization, or inspection conflict resolution.
6. Architecture and Code Organization
Backend
Keep FastAPI route handlers focused on HTTP concerns.
Use Pydantic schemas for request and response validation.
Keep business rules in appropriate service functions or modules.
Use SQLAlchemy for database access.
Use Alembic for schema migrations.
Apply authorization checks to protected operations.
Use transactions for related database changes.
Return consistent HTTP status codes and safe error responses.
Do not expose ORM internals or sensitive data unnecessarily.
Frontend
Use TypeScript and typed API models.
Keep API communication separate from presentation components.
Keep role-aware navigation and protected pages consistent with backend permissions.
Build focused, reusable components where useful.
Provide loading, empty, error, and success states.
Keep customer, agent, and admin experiences clearly separated.
Do not rely on client-side checks as the only access control.
Database
PostgreSQL is the authoritative application database.
Use migrations for schema changes.
Preserve foreign-key relationships and data integrity.
Avoid destructive database resets.
Do not introduce a second database without approval.
7. Security Rules
Never store plaintext passwords.
Never hardcode secrets, API keys, or production credentials.
Use environment variables and keep real `.env` files out of version control.
Validate all request data on the backend.
Validate uploaded file type, size, and permitted content.
Store ticket attachments in private storage and enforce access checks when serving them.
Prevent customers from accessing tickets they do not own.
Prevent customers from accessing internal agent notes.
Prevent users from reading notifications belonging to other users.
Enforce role permissions on every protected backend operation.
Do not log passwords, access tokens, or other secrets.
8. Ticket Workflow Rules
A ticket must have a valid customer owner.
Ticket status and priority must use the project's established values.
Only authorized roles may change assignment, status, or priority.
Customer-visible replies and internal notes must remain distinguishable.
Internal notes must never appear in customer-facing APIs or UI.
Ticket history should preserve the sequence of relevant conversation and status activity where supported.
Attachment access must be checked against the ticket's authorization rules.
Do not invent new ticket states or workflow transitions without documenting and approving them.
9. Knowledge Base Rules
Public knowledge-base pages must expose only published content intended for public access.
Search results must not leak drafts or restricted content.
Administrative content-management operations must require admin authorization.
Keep article content, publication state, and search behavior consistent with the existing data model and API contract.
10. Notifications and Auditability
Notifications must be scoped to their intended user.
Do not expose one user's notifications to another user.
Follow existing notification event and read-state behavior.
Preserve audit records for actions covered by the existing project design.
Do not claim an event is audited unless the implementation actually records it.
11. Development Workflow
For each task:
Identify the relevant PRD requirement.
Inspect the current implementation before editing.
Identify affected frontend, backend, database, and documentation files.
Write a small implementation plan.
Implement the smallest complete change.
Add or update tests.
Run relevant tests and checks.
Review authorization and data exposure.
Update documentation when behavior or contracts change.
Report changed files, verification performed, and remaining work.
Do not mark a task complete merely because code was written. A task is complete only after its acceptance criteria and relevant checks have been verified.
12. Testing Expectations
Add or maintain tests for:
Authentication success and failure.
Role-based access control.
Customer ticket ownership boundaries.
Ticket creation and retrieval.
Ticket status and priority updates.
Customer-visible replies.
Internal-note privacy.
Attachment validation and access control.
Knowledge-base public visibility and admin management.
User and category administration.
Notification ownership.
Dashboard and analytics responses.
Use:
`pytest` for backend tests.
`Vitest` for frontend unit tests.
`Playwright` for important end-to-end workflows.
Run the checks available in the repository. Clearly report tests that could not be run. Never claim a test passed unless it was actually executed and passed.
13. Current MVP Constraints
The current AssistFlow project package is an MVP starter implementation. Its documented stack and feature areas include React/Vite/Tailwind, FastAPI, PostgreSQL, SQLAlchemy/Alembic, three roles, ticket workflows, knowledge-base functionality, notifications, admin management, and private local attachment storage.
Do not claim production readiness, cloud attachment storage, external messaging integrations, SLA automation, AI functionality, or a deployed production service unless those capabilities are implemented and verified.
14. Completion Report Format
At the end of an implementation task, report:
Requirement: PRD requirement or user request addressed.
Changes: Files and behavior changed.
Security: Relevant authorization and data privacy checks.
Tests run: Exact commands and outcomes.
Not verified: Any checks not executed.
Remaining work: Known gaps or follow-up tasks.
Keep all decisions and implementation work specific to AssistFlow.