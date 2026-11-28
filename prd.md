AssistFlow — Product Requirements Document (PRD)
Product name: AssistFlow
Product description: Customer Support & Knowledge Management Platform
Document status: Project-specific working PRD
Version: 1.0
---
1. Product Overview
1.1 Introduction
AssistFlow is a full-stack customer support portal with an integrated knowledge base. It provides a central place for customers to raise and track support tickets, support agents to manage and resolve requests, and administrators to manage users, support operations, categories, and knowledge-base content.
The application is designed around three roles: `customer`, `agent`, and `admin`.
1.2 Problem Statement
When customer support requests are handled through disconnected channels, customers may struggle to track their issues and support teams may lack a consistent way to assign, prioritize, investigate, and resolve requests. Repeated questions can also consume agent time when useful answers are not organized in a searchable knowledge base.
AssistFlow addresses these needs through a role-based ticket workflow, ticket conversations, notifications, administrative oversight, and a public knowledge base.
1.3 Product Vision
Provide a straightforward and centralized support experience in which customers can find answers, submit requests, follow progress, and communicate with support teams, while agents and administrators can manage the support workload efficiently.
2. Goals and Success Outcomes
Allow customers to register, sign in, create support tickets, and follow their ticket history.
Allow agents to view and manage assigned or available support work.
Allow agents to communicate with customers through ticket replies and maintain internal notes.
Allow administrators to manage users, roles, account status, ticket categories, and knowledge-base content.
Provide a searchable public knowledge base to help users find answers.
Provide dashboards and notifications that make support activity visible.
Enforce authentication and role-based access control on the backend.
Success should be evaluated through working end-to-end role workflows, correct authorization, reliable ticket state changes, successful knowledge-base search, and verified automated tests.
3. Users and Roles
3.1 Customer
A customer uses AssistFlow to get help.
Needs and capabilities
Register and sign in.
View a customer dashboard.
Create a support ticket.
Provide ticket details and upload permitted attachments.
View ticket status, priority, replies, and history.
Reply to a ticket conversation.
View notifications.
Search and read public knowledge-base articles.
3.2 Support Agent
An agent handles customer requests.
Needs and capabilities
Sign in to the agent workspace.
View the ticket queue and assigned work.
Open ticket details and review the conversation.
Update ticket status and priority according to permissions.
Assign or manage ticket ownership where permitted.
Send customer-visible replies.
Add internal notes that are not exposed to customers.
Review relevant ticket activity.
3.3 Administrator
An administrator oversees the support portal.
Needs and capabilities
Access an administrative dashboard and support metrics.
Manage users and their roles or account status.
Manage ticket categories.
Manage knowledge-base content through the content-management interface.
Review ticket and support activity.
Access administrative functions according to authorization rules.
4. Scope
4.1 In Scope
Role-based authentication for customer, agent, and admin.
Customer registration and login.
Customer dashboard and ticket history.
Ticket creation, viewing, replies, and permitted attachment uploads.
Agent ticket queue and ticket management.
Internal notes and customer-visible replies.
Ticket status and priority management.
Notifications.
Public knowledge-base article browsing and search.
Admin dashboard and analytics.
Admin user management.
Ticket category management.
Knowledge-base content management.
REST API implemented with FastAPI.
PostgreSQL persistence through SQLAlchemy and Alembic.
Responsive React user interface.
4.2 Out of Scope for the Current MVP
The following are not established as implemented requirements for the current MVP and must not be assumed to exist:
AI chatbot or generative-AI ticket resolution.
Automatic sentiment analysis or ticket classification.
Email, SMS, or WhatsApp integrations.
Third-party CRM integrations.
Multi-tenant enterprise organization management.
Cloud object storage for attachments.
SLA automation and escalation policies.
Production deployment or uptime commitments.
These may be considered later only after requirements are agreed.
5. Functional Requirements
5.1 Authentication and Authorization
FR-AUTH-01: The system shall allow users to authenticate.
FR-AUTH-02: The system shall support `customer`, `agent`, and `admin` roles.
FR-AUTH-03: Protected API operations shall require valid authentication.
FR-AUTH-04: The backend shall enforce role-based permissions.
FR-AUTH-05: Users shall only access resources permitted for their role and ownership.
FR-AUTH-06: Passwords shall be stored using secure password hashing.
FR-AUTH-07: The application shall provide logout behavior.
5.2 Customer Ticket Management
FR-TICKET-01: Customers shall be able to create support tickets.
FR-TICKET-02: A ticket shall capture the information required by the ticket form, including its subject and description.
FR-TICKET-03: Customers shall be able to view their own tickets.
FR-TICKET-04: Customers shall be able to view ticket status and priority.
FR-TICKET-05: Customers shall be able to participate in ticket conversations.
FR-TICKET-06: Customers shall be able to upload permitted ticket attachments.
FR-TICKET-07: Customers shall be able to review their ticket history.
FR-TICKET-08: Customers shall not be able to access another customer's private tickets.
5.3 Agent Ticket Workflow
FR-AGENT-01: Agents shall be able to view the support ticket queue.
FR-AGENT-02: Agents shall be able to view ticket details and conversation history.
FR-AGENT-03: Agents shall be able to manage ticket assignment according to permissions.
FR-AGENT-04: Agents shall be able to update ticket status.
FR-AGENT-05: Agents shall be able to update ticket priority.
FR-AGENT-06: Agents shall be able to send customer-visible replies.
FR-AGENT-07: Agents shall be able to add internal notes.
FR-AGENT-08: Internal notes shall not be visible to customers.
5.4 Administration
FR-ADMIN-01: Administrators shall be able to view dashboard analytics.
FR-ADMIN-02: Administrators shall be able to view support ticket activity.
FR-ADMIN-03: Administrators shall be able to manage user records.
FR-ADMIN-04: Administrators shall be able to manage user roles and account status according to system rules.
FR-ADMIN-05: Administrators shall be able to manage ticket categories.
FR-ADMIN-06: Administrators shall be able to manage knowledge-base content.
FR-ADMIN-07: Administrative endpoints shall reject unauthorized users.
5.5 Knowledge Base
FR-KB-01: The system shall provide public access to published knowledge-base articles.
FR-KB-02: Users shall be able to browse knowledge-base content.
FR-KB-03: Users shall be able to search articles.
FR-KB-04: Administrators shall be able to manage knowledge-base content.
FR-KB-05: Unpublished or restricted content shall not be exposed through public knowledge-base views.
5.6 Notifications
FR-NOTIFY-01: The system shall provide in-application notifications for relevant support activity.
FR-NOTIFY-02: Users shall only access their own notifications.
FR-NOTIFY-03: Notification behavior shall respect the event and recipient rules implemented by the backend.
5.7 Attachments
FR-FILE-01: The ticket workflow shall accept permitted attachments.
FR-FILE-02: Uploads shall be validated by the backend.
FR-FILE-03: Attachment access shall be restricted to authorized users.
FR-FILE-04: The MVP uses private local file storage; cloud storage is not part of the current confirmed scope.
6. Core Workflows
6.1 Customer Support Workflow
Customer registers or signs in.
Customer opens the customer dashboard.
Customer creates a ticket and supplies the required details.
The system stores the ticket and makes it available to the support workflow.
Customer can return to view status, replies, and ticket history.
Customer and agent communicate through the ticket conversation.
Customer receives relevant in-app notifications.
6.2 Agent Workflow
Agent signs in.
Agent opens the ticket queue.
Agent selects a ticket and reviews its details.
Agent manages assignment, status, and priority as permitted.
Agent sends a public reply or adds an internal note.
The ticket activity is persisted and reflected in the relevant views.
6.3 Administrator Workflow
Administrator signs in.
Administrator reviews dashboard analytics and support activity.
Administrator manages users, roles, and account status.
Administrator maintains ticket categories.
Administrator creates or updates knowledge-base content.
6.4 Knowledge-Base Workflow
A visitor opens the public knowledge base.
The visitor browses or searches articles.
The visitor opens a published article.
Administrators maintain the article content through the admin content-management interface.
7. High-Level Data Areas
The application persists data for the following domain areas:
Users and roles.
Support tickets.
Ticket replies or conversation messages.
Ticket attachments.
Ticket categories.
Knowledge-base articles.
Notifications.
Audit records.
The actual database schema and constraints are defined by the project's database documentation and SQLAlchemy/Alembic implementation.
8. Technology Stack
Layer	Technology
Frontend	React
Frontend tooling	Vite
Frontend language	TypeScript
Styling	Tailwind CSS
Backend	Python, FastAPI
ORM	SQLAlchemy
Database migrations	Alembic
Database	PostgreSQL
Authentication	JWT-based authentication
Local development	Docker Compose
Frontend end-to-end testing	Playwright
Frontend unit testing	Vitest
Backend testing	pytest
Do not silently replace the established project stack.
9. Non-Functional Requirements
9.1 Security
Enforce authorization on the backend, not only in the frontend.
Hash passwords securely.
Validate user input and uploaded files.
Keep secrets in environment variables.
Do not expose private ticket conversations, internal notes, or attachments to unauthorized users.
Avoid returning sensitive implementation details in API errors.
9.2 Reliability and Data Integrity
Persist ticket changes and conversation messages consistently.
Keep ticket ownership and access rules enforceable.
Ensure internal notes remain private.
Handle failed API requests with clear feedback.
Preserve audit-relevant administrative and support actions where implemented.
9.3 Usability
Provide role-appropriate navigation and dashboards.
Make ticket status and priority understandable.
Provide clear loading, empty, success, and error states.
Keep customer, agent, and admin workflows responsive and understandable.
9.4 Maintainability
Keep frontend and backend responsibilities separate.
Keep API routes, schemas, business logic, and database access organized.
Use Alembic migrations for database schema changes.
Add tests for important business rules and access-control boundaries.
10. Acceptance Criteria
The MVP can be considered functionally ready for review when the following are verified:
[ ] A customer can register and sign in.
[ ] A customer can create a ticket and see it in their ticket history.
[ ] A customer cannot read another customer's ticket.
[ ] A customer and an agent can exchange customer-visible replies.
[ ] An agent can add an internal note and the customer cannot see it.
[ ] An authorized agent can update ticket status and priority.
[ ] An administrator can manage users and roles.
[ ] An administrator can manage ticket categories.
[ ] An administrator can manage knowledge-base content.
[ ] Public users can browse and search published knowledge-base articles.
[ ] Relevant in-app notifications are visible only to their intended recipients.
[ ] Ticket attachments are validated and access-controlled.
[ ] Backend authorization tests cover role and ownership boundaries.
[ ] Frontend and backend tests pass.
[ ] The application starts successfully using the documented local setup.
11. Risks and Open Decisions
Production deployment target and hosting configuration need to be explicitly selected.
Attachment retention, size limits, and future cloud-storage strategy may need product decisions.
Exact ticket status and priority values must remain consistent with the implemented API and database enums.
Notification event coverage and read/unread behavior should be verified against the implementation.
SLA rules, escalation, and external messaging integrations are not part of the confirmed current MVP.
12. Document Governance
This PRD describes AssistFlow only. If a feature is not described here or in the project's approved supporting documentation, do not assume it is required. When requirements conflict with implementation or other project documents, identify the discrepancy and request a decision rather than silently changing the product scope.