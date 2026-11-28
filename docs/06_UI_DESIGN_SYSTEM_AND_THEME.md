06. UI Design System, Page Blueprint & Responsive Wireframes
1. Design Vision
Product: Customer Support Portal with Knowledge Base
Design direction: Modern, calm, trustworthy SaaS helpdesk
Visual identity: Midnight Navy + Teal + Soft Cloud
UI principles: Clear hierarchy, low visual clutter, fast ticket
handling, accessible contrast, consistent components, and role-specific
navigation.
The portal has three main workspaces: - Customer workspace: Help
customers find answers, create tickets, and follow progress. - Agent
workspace: Help agents triage, assign, reply to, and resolve tickets
efficiently. - Admin workspace: Help administrators manage users,
categories, knowledge articles, and operational activity.
Do not use one generic dashboard for every role. Keep the same design
system, but tailor navigation, page content, and primary actions to each
role.
2. Color Theme
2.1 Primary palette --- Midnight Navy + Teal
---
Token                   Hex                     Usage
---
`brand-950`             `#102A43`               Main sidebar, dark
header, strong brand
areas
`brand-900`             `#163A5F`               Hover/active dark
navigation
`brand-700`             `#176B87`               Links and secondary
brand actions
`primary-600`           `#0F8B8D`               Primary buttons,
selected controls
`primary-700`           `#0B7476`               Primary button hover
`primary-100`           `#D9F3F0`               Selected backgrounds,
subtle highlights
`accent-500`            `#F4A261`               Small highlights,
attention cues
`page-bg`               `#F4F7FA`               Main application
background
`surface`               `#FFFFFF`               Cards, panels, dialogs
`surface-muted`         `#EAF0F5`               Secondary panels and
table headers
`border`                `#D8E1E8`               Dividers, input and
card borders
`text-primary`          `#172B4D`               Main text
`text-secondary`        `#526579`               Supporting text
`text-muted`            `#718096`               Hints and timestamps
`success`               `#16845B`               Successful actions and
resolved state
`success-bg`            `#E4F5EC`               Success badge
background
`warning`               `#A65D00`               Pending and warning
states
`warning-bg`            `#FFF2D9`               Warning badge
background
`danger`                `#B42318`               Errors, destructive
actions, urgent state
`danger-bg`             `#FDECEC`               Error badge background
`info`                  `#245EA8`               Informational state
`info-bg`               `#EAF2FF`               Informational badge
background
2.2 Ticket status colors
Use the same status color consistently in cards, tables, ticket details,
and filters.
Status        Text        Background
---
Open          `#245EA8`   `#EAF2FF`
In Progress   `#0B7476`   `#D9F3F0`
Pending       `#A65D00`   `#FFF2D9`
Resolved      `#16845B`   `#E4F5EC`
Closed        `#526579`   `#EAF0F5`
Priority should be communicated separately from status: - Low: neutral
gray - Medium: blue - High: orange - Urgent: red
Do not rely on color alone. Always show a text label and, where useful,
an icon.
2.3 Color usage rules
Use navy for the main navigation and strong structural elements, not
for every card.
Use teal for the primary action and selected states. A page should
have one visually dominant primary action.
Keep most content surfaces white against a very light blue-gray page
background.
Use orange sparingly for attention, not as a second primary color.
Reserve red for destructive actions, errors, and urgent priority.
Avoid gradients on every card, excessive shadows, neon colors, and
multiple unrelated accent colors.
Keep text contrast readable. Do not place small white text on pale
teal or pale orange backgrounds.
3. Typography, Spacing & Shape
3.1 Typography
Recommended font: Inter with system fallback.
Element                Desktop size     Weight
---
Page title                26--30 px        700
Section heading           18--20 px        600
Card title                15--16 px        600
Body text                 14--16 px        400
Table text                13--14 px   400--500
Labels/helper text        12--13 px        500
Button text                   14 px        600
Use sentence case for labels and headings. Avoid all-caps for long
headings.
3.2 Spacing scale
Use a consistent 4px-based spacing system: - `4px`: icon/text micro
gap - `8px`: compact control spacing - `12px`: form field internal
grouping - `16px`: standard component gap - `24px`: card padding and
section gap - `32px`: major section separation - `40px`: page-level
separation
Desktop content padding: 28--32px.
Tablet content padding: 20--24px.
Mobile content padding: 16px.
3.3 Borders, radius & elevation
Inputs and buttons: 8px radius.
Cards and panels: 12px radius.
Dialogs and larger overlays: 16px radius.
Use 1px subtle borders for most cards.
Use soft shadows only for floating menus, dialogs, and elevated
overlays.
Avoid heavy shadows around every card.
4. Global Application Shell
4.1 Desktop layout
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ LOGO  Support Portal        Global Search...            Help  🔔  Profile  │
├───────────────────┬────────────────────────────────────────────────────────┤
│ WORKSPACE         │                                                        │
│ ▣ Overview        │  Page title                         Primary action     │
│ ▣ Tickets         │  Short page description                                │
│ ▣ Knowledge Base  │                                                        │
│ ▣ Notifications   │  Main page content                                     │
│                   │                                                        │
│ ACCOUNT           │                                                        │
│ ▣ Profile         │                                                        │
│ ⚙ Settings        │                                                        │
│                   │                                                        │
│ Help & support    │                                                        │
└───────────────────┴────────────────────────────────────────────────────────┘
```
4.2 Shell behavior
Sidebar width: approximately 248px expanded and 76px collapsed.
Header height: approximately 64px.
Keep the page title and primary action in a consistent page header.
Highlight the active navigation item with a teal-tinted background
and a clear left/side indicator.
Use role-specific navigation menus. Customers must not see
agent/admin navigation.
Profile menu contains profile, account settings if implemented, and
sign out.
Notification bell displays unread count and opens the notification
panel.
On mobile, replace the persistent sidebar with a slide-in drawer and
a compact top bar.
4.3 Role-specific navigation
Customer - Overview - My Tickets - Create Ticket - Knowledge Base -
Notifications - Profile
Agent - Overview - My Queue - All Tickets (if permitted) - Knowledge
Base - Notifications - Profile
Admin - Overview - Tickets - Users - Categories - Knowledge Base /
CMS - Audit Activity - Notifications - Profile
Only show routes and features that are implemented and authorized by the
backend.
5. Public Pages
5.1 Knowledge Base landing page --- `/kb`
Purpose: Help visitors solve common issues before creating a ticket.
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ LOGO Support Center                      Sign in       Create account   │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│                   How can we help you today?                            │
│          Search guides, FAQs, and troubleshooting articles              │
│                                                                          │
│       ┌──────────────────────────────────────────────────────┐           │
│       │  Search for an answer...                         🔍  │           │
│       └──────────────────────────────────────────────────────┘           │
│                                                                          │
│  BROWSE BY CATEGORY                                                      │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐               │
│  │ Account & Login│ │ Payments       │ │ Technical Help │               │
│  │ Browse articles│ │ Browse articles│ │ Browse articles│               │
│  └────────────────┘ └────────────────┘ └────────────────┘               │
│                                                                          │
│  POPULAR ARTICLES                                                        │
│  • How to reset your password                              View article │
│  • How to update account details                           View article │
│  • Troubleshooting sign-in issues                           View article │
│                                                                          │
│  Still need help?  [Contact Support]                                     │
└──────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Search by article title/content and filter by
category. - Show published articles only. - Show helpful empty state
when no articles match. - Include a clear route to sign in/contact
support. - Do not show admin draft content publicly.
5.2 Article detail --- `/kb/:slug`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ LOGO Support Center                              Search       Sign in   │
├──────────────────────────────────────────────────────────────────────────┤
│ Home / Knowledge Base / Account & Login                                  │
│                                                                          │
│ ┌──────────────────────────────────────────────┐  ┌───────────────────┐ │
│ │ How to reset your password                   │  │ RELATED ARTICLES  │ │
│ │ Updated: date                                │  │ • Sign-in issues  │ │
│ │                                              │  │ • Update email    │ │
│ │ Article content and step-by-step guidance   │  │ • Account security│ │
│ │                                              │  │                   │ │
│ │ 1. Open the sign-in page                     │  │ NEED MORE HELP?   │ │
│ │ 2. Select Forgot password                    │  │ [Contact Support] │ │
│ │ 3. Follow the instructions                   │  └───────────────────┘ │
│ └──────────────────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Render article content safely; sanitize Markdown/HTML
according to backend security rules. - Show category, updated date, and
related articles when available. - Related article suggestions can be
omitted in the MVP if no recommendation API exists.
5.3 Login --- `/login`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ LOGO Support Portal                                                      │
├───────────────────────────────┬──────────────────────────────────────────┤
│                               │                                          │
│       Welcome back            │       Sign in to your account            │
│                               │                                          │
│  Support that keeps work      │       Email address                      │
│  moving forward.              │       [____________________________]     │
│                               │                                          │
│  Find answers, follow         │       Password                            │
│  requests, and stay informed. │       [__________________________] 👁     │
│                               │                                          │
│                               │       [          Sign in          ]      │
│                               │                                          │
│                               │       New here? Create an account       │
└───────────────────────────────┴──────────────────────────────────────────┘
```
Requirements: - Email and password fields with clear labels. - Show/hide
password control. - Disable submit while request is in progress. - Show
generic invalid-credentials feedback. - Show rate-limit feedback when
API returns `429`. - Registration link. Do not add social login or
password-reset flows unless they are implemented.
5.4 Registration --- `/register`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ LOGO Support Portal                                                      │
├───────────────────────────────┬──────────────────────────────────────────┤
│                               │       Create your account                │
│       Welcome to support      │                                          │
│                               │       Full name                           │
│       Get help and track      │       [____________________________]     │
│       every support request.  │       Email address                      │
│                               │       [____________________________]     │
│                               │       Password                            │
│                               │       [____________________________]     │
│                               │       [       Create account      ]      │
│                               │       Already registered? Sign in        │
└───────────────────────────────┴──────────────────────────────────────────┘
```
Requirements: - Public registration always creates a `customer` role. -
Do not expose a role selector. - Display validation errors next to the
relevant fields. - Explain password requirements before submission if
the backend enforces them.
6. Customer Workspace
6.1 Customer dashboard --- `/customer/dashboard` (or agreed customer home route)
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ CUSTOMER WORKSPACE                         Search       🔔  My Profile  │
├───────────────────┬──────────────────────────────────────────────────────┤
│ OVERVIEW          │  Good morning, Alex                                  │
│ Dashboard         │  What can we help you with today?                    │
│ My Tickets        │                                                      │
│ Create Ticket     │  [ + Create a ticket ]      [ Browse help articles ] │
│ Knowledge Base    │                                                      │
│ Notifications     │  YOUR SUPPORT SUMMARY                                │
│ Profile           │  ┌────────────┐ ┌────────────┐ ┌────────────┐       │
│                   │  │ Open       │ │ In progress│ │ Resolved   │       │
│                   │  │     3      │ │     2      │ │     12     │       │
│                   │  └────────────┘ └────────────┘ └────────────┘       │
│                   │                                                      │
│                   │  RECENT TICKETS                    [View all]       │
│                   │  ┌───────────────────────────────────────────────┐  │
│                   │  │ ID       SUBJECT          STATUS       UPDATED│  │
│                   │  │ SUP-1021 Login issue      In progress  Today  │  │
│                   │  │ SUP-1020 Payment question Pending      Monday │  │
│                   │  └───────────────────────────────────────────────┘  │
└───────────────────┴──────────────────────────────────────────────────────┘
```
Requirements: - Summary counts must come from real API data, not
hardcoded demo numbers. - Show recent tickets belonging only to the
signed-in customer. - Keep Create Ticket as the main action. - Include
helpful first-use empty state for customers with no tickets.
6.2 My Tickets --- `/tickets/my`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ My Tickets                                             [ + New Ticket ]  │
│ Track your requests and see the latest updates.                          │
├──────────────────────────────────────────────────────────────────────────┤
│ [ Search by ticket ID or subject...                    ]                 │
│ [Status ▾] [Priority ▾] [Category ▾] [Date ▾]       [Clear filters]      │
├──────────────────────────────────────────────────────────────────────────┤
│ TICKET       SUBJECT              STATUS        PRIORITY      UPDATED    │
│ SUP-1021     Login issue          In progress   High          Today      │
│ SUP-1020     Payment question     Pending       Medium        Yesterday  │
│ SUP-1019     Access request       Resolved      Low           2 days ago │
├──────────────────────────────────────────────────────────────────────────┤
│ Showing 1–10 of N                                  [Previous] [Next]     │
└──────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Search, filters, pagination, and sorting should match
supported API query parameters. - On mobile, render each ticket as a
stacked card rather than a wide overflowing table. - Clicking a row/card
opens the ticket detail page.
6.3 Create Ticket --- `/tickets/new`
Use a guided form with clear sections, not a crowded single panel.
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ Create a Ticket                                                          │
│ Tell us what happened. Our support team will follow up.                  │
├──────────────────────────────────────────────────────────────────────────┤
│  1. ISSUE DETAILS  ───────────────────────────────────────────────────   │
│                                                                          │
│  Subject                                                                 │
│  [_______________________________________________________________]      │
│                                                                          │
│  Category                         Priority                               │
│  [Select category ▾]              [Medium ▾]                             │
│                                                                          │
│  Description                                                             │
│  [                                                               ]      │
│  [ Describe the issue and what you have tried...                  ]      │
│  [                                                               ]      │
│                                                                          │
│  2. ATTACHMENTS                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │  Drop files here or [Browse files]                               │   │
│  │  PDF, PNG, JPG, JPEG, DOCX, TXT · Maximum 10 MB per file         │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  [Selected file name]                                  [Remove]          │
│                                                                          │
│                                  [Cancel] [Submit Ticket]                │
└──────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Validate required fields before submission. - Show
allowed file types and 10 MB per-file limit near the upload control. -
Show selected filename, size, upload progress where supported, and
remove action. - Explain validation failures in plain language. -
Prevent duplicate submission while request is processing. - Do not claim
upload progress if the implementation does not report it.
6.4 Ticket detail --- `/tickets/:id`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ My Tickets / SUP-1021                              [Back to tickets]     │
│ Login issue                                                               │
│ [In Progress]  [High]  Authentication                                    │
├──────────────────────────────────────────────┬───────────────────────────┤
│ CONVERSATION                                 │ TICKET INFORMATION        │
│                                              │                           │
│ Alex · Customer · 10:20 AM                   │ Ticket: SUP-1021          │
│ I cannot sign in after changing password.   │ Status: In Progress       │
│                                              │ Priority: High            │
│ Support Agent · 11:05 AM                     │ Category: Authentication │
│ Please try the following steps...           │ Created: date             │
│                                              │ Updated: date             │
│ Alex · Customer · 11:30 AM                   │                           │
│ I tried this, but the issue remains.        │ ATTACHMENTS               │
│                                              │ [login-error.png]         │
│                                              │                           │
│ [Write a reply...                         ] │ TICKET HISTORY            │
│ [Attach file]                 [Send Reply]  │ Open → In Progress        │
│                                              │                           │
└──────────────────────────────────────────────┴───────────────────────────┘
```
Requirements: - Customers see only public messages, never internal
notes. - Show authorized attachment download links only. - Show
chronological status history. - Clearly label sender and timestamp. -
Keep reply composer visible and easy to use. - On mobile, stack
conversation first, then ticket information and history.
6.5 Customer notifications --- `/notifications`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ Notifications                                      [Mark all as read]    │
├──────────────────────────────────────────────────────────────────────────┤
│ [All] [Unread]                                                           │
│                                                                          │
│ ● Ticket SUP-1021 has a new reply                         10 min ago     │
│   Your support agent replied to your request.                            │
│                                                                          │
│ ○ Ticket SUP-1020 status changed to Pending                Yesterday     │
│   Open ticket to view the latest status.                                 │
│                                                                          │
│                         [Load more / Pagination]                         │
└──────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Show unread/read state, timestamp, and related ticket
link. - Support mark-one-read and mark-all-read API actions. - Do not
expose notifications belonging to another user.
7. Agent Workspace
7.1 Agent dashboard --- `/agent/dashboard`
``` text
┌──────────────────────────────────────────────────────────────────────────┐
│ AGENT WORKSPACE                            Search       🔔  Agent       │
├───────────────────┬──────────────────────────────────────────────────────┤
│ WORKSPACE         │  Good morning, Jordan                                │
│ Overview          │  Your support workload at a glance                   │
│ My Queue          │                                                      │
│ All Tickets       │  ┌────────────┐ ┌────────────┐ ┌────────────┐       │
│ Knowledge Base    │  │ Assigned   │ │ Pending    │ │ Resolved   │       │
│ Notifications     │  │     18     │ │      6     │ │     42     │       │
│ Profile           │  └────────────┘ └────────────┘ └────────────┘       │
│                   │                                                      │
│                   │  PRIORITY WORK                                      │
│                   │  ┌───────────────────────────────────────────────┐  │
│                   │  │ SUP-1021  Login issue      High     Open      │  │
│                   │  │ SUP-1024  Payment issue    Urgent   Open      │  │
│                   │  └───────────────────────────────────────────────┘  │
│                   │                                                      │
│                   │  [Open My Queue]                                    │
└───────────────────┴──────────────────────────────────────────────────────┘
```
Requirements: - Counts and workload must be based on authorized API
data. - Do not show SLA countdowns unless SLA rules and API fields are
implemented. - Provide a direct path to the agent queue.
7.2 Agent queue --- `/agent/queue`
Use an inbox-style three-panel layout on wide screens. It is the key
differentiating interface for the support agent.
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ AGENT INBOX                     Search tickets...             🔔  Profile  │
├──────────────────┬──────────────────────────────┬─────────────────────────┤
│ QUEUES           │ TICKET LIST                  │ SELECTED TICKET         │
│                  │                              │                         │
│ My open (12)     │ [Search subject or ID...]    │ SUP-1021                │
│ Unassigned (8)   │ [Status ▾] [Priority ▾]      │ Login issue             │
│ All tickets      │                              │                         │
│                  │ ┌──────────────────────────┐ │ Customer: Alex          │
│ FILTERS          │ │ SUP-1024 Payment failed  │ │ Priority: High          │
│ Status           │ │ Urgent · Unassigned      │ │ Status: Open            │
│ Priority         │ ├──────────────────────────┤ │ Assignee: Jordan        │
│ Category         │ │ SUP-1021 Login issue     │ │                         │
│ Assignee         │ │ High · Assigned to me    │ │ Latest message          │
│                  │ ├──────────────────────────┤ │ Customer message...     │
│                  │ │ SUP-1019 Access request  │ │                         │
│                  │ │ Low · Resolved           │ │ [Open full ticket]      │
│                  │ └──────────────────────────┘ │                         │
└──────────────────┴──────────────────────────────┴─────────────────────────┘
```
Requirements: - Filters: status, priority, category, assignee/assignment
state, keyword, as supported by API. - Clearly distinguish unassigned
and assigned tickets. - Use keyboard-accessible row selection. - On
smaller screens, collapse into a ticket list followed by a separate
ticket detail route; do not squeeze three columns onto mobile.
7.3 Agent ticket detail --- `/agent/tickets/:id`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ Queue / SUP-1021                                      [Previous] [Next]    │
├──────────────────────────────────────────────┬─────────────────────────────┤
│ CONVERSATION                                 │ TICKET CONTROLS              │
│                                              │                              │
│ Customer · 10:20 AM                          │ Status                       │
│ I cannot sign in...                          │ [In Progress ▾]              │
│                                              │                              │
│ Agent · 11:05 AM                             │ Priority                     │
│ Please try these steps...                    │ [High ▾]                     │
│                                              │                              │
│ Customer · 11:30 AM                          │ Assignee                     │
│ The issue remains.                           │ [Jordan ▾]                   │
│                                              │                              │
│ REPLY COMPOSER                               │ CUSTOMER DETAILS             │
│ [Public reply ▾]                             │ Name / email                 │
│ [Write a response...                      ] │ Related ticket details      │
│ [Attach file]                  [Send]       │                              │
│                                              │ TICKET HISTORY               │
│                                              │ Open → In Progress           │
└──────────────────────────────────────────────┴─────────────────────────────┘
```
Requirements: - Reply mode must clearly distinguish Public reply
from Internal note. - Internal notes must be visually distinct
(e.g., pale amber panel and explicit "Visible to staff only" label). -
Confirm before destructive or consequential actions where appropriate. -
Assignment, priority, and status controls must reflect backend
permissions and valid transitions. - Display customer-visible messages
and internal notes to authorized staff only.
8. Admin Workspace
8.1 Admin dashboard --- `/admin/dashboard`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ ADMIN CONSOLE                       Search...                🔔  Admin    │
├───────────────────┬────────────────────────────────────────────────────────┤
│ OVERVIEW          │  Operations overview                                   │
│ Dashboard         │  Monitor support activity and portal content          │
│ Tickets           │                                                        │
│                   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│ MANAGEMENT        │  │ Users    │ │ Tickets  │ │ Open     │ │ Resolved │  │
│ Users             │  │   120    │ │   458    │ │    24    │ │   380    │  │
│ Categories        │  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│                   │                                                        │
│ CONTENT           │  ┌──────────────────────┐ ┌─────────────────────────┐ │
│ Knowledge Base    │  │ Ticket status trend  │ │ Tickets by category     │ │
│ CMS Articles      │  │                      │ │                         │ │
│                   │  │        CHART         │ │         CHART           │ │
│ SYSTEM            │  └──────────────────────┘ └─────────────────────────┘ │
│ Audit Activity    │                                                        │
│ Notifications     │  RECENT ADMIN ACTIVITY                                 │
│ Profile           │  ┌──────────────────────────────────────────────────┐ │
│                   │  │ Agent assigned SUP-1021                          │ │
│                   │  │ FAQ article published                             │ │
│                   │  │ Customer account created                          │ │
│                   │  └──────────────────────────────────────────────────┘ │
└───────────────────┴────────────────────────────────────────────────────────┘
```
Requirements: - Use real aggregate API data. Never hardcode dashboard
numbers in production UI. - Use simple charts with labels, legends, and
accessible text summaries. - If analytics endpoints are not part of the
MVP API, show operational lists/counts that can be derived from existing
endpoints instead of inventing metrics.
8.2 User management --- `/admin/users`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ User Management                                          [ + Add User ]   │
│ Manage portal access and user roles.                                      │
├────────────────────────────────────────────────────────────────────────────┤
│ [Search name or email...]  [Role ▾] [Status ▾]             [Clear]        │
├────────────────────────────────────────────────────────────────────────────┤
│ USER             EMAIL                 ROLE       STATUS       ACTIONS    │
│ Alex Morgan      alex@example.com      Customer   Active       [View ▾]   │
│ Jordan Lee       jordan@example.com    Agent      Active       [Edit ▾]   │
│ Sam Taylor       sam@example.com       Agent      Inactive     [Edit ▾]   │
│                                                                          │
│ Pagination                                                               │
└────────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Search and filter users. - Role and active status
changes require confirmation. - Prevent self-demotion/deactivation and
last-admin lockout according to backend rules. - Show clear
success/error feedback after changes.
8.3 Category management --- `/admin/categories`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ Ticket Categories                                      [ + New Category ]│
│ Organize incoming support requests.                                      │
├────────────────────────────────────────────────────────────────────────────┤
│ CATEGORY              DESCRIPTION                 STATUS       ACTIONS   │
│ Account & Login       Sign-in and profile issues  Active       [Edit]    │
│ Payments              Billing and payment help    Active       [Edit]    │
│ Technical Support     Product and technical help  Active       [Edit]    │
│ Other                 General support requests     Inactive     [Edit]    │
└────────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Create, edit, activate, and deactivate categories using
the documented API. - Inactive categories must not be selectable for new
tickets. - Explain if a category cannot be deactivated due to business
rules, if such a rule is implemented.
8.4 CMS article management --- `/admin/cms/articles`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ Knowledge Base Articles                                  [ + New Article ]│
├────────────────────────────────────────────────────────────────────────────┤
│ [Search articles...]                [All ▾] [Draft ▾] [Published ▾]       │
├────────────────────────────────────────────────────────────────────────────┤
│ TITLE                     CATEGORY          STATUS        UPDATED        │
│ Reset your password       Account & Login   Published     Today          │
│ Payment troubleshooting   Payments           Draft         Yesterday      │
│ Account security tips     Account & Login   Published     2 days ago     │
│                                                                          │
│                                              [Edit] [Preview] [Delete]   │
└────────────────────────────────────────────────────────────────────────────┘
```
8.5 CMS article editor --- `/admin/cms/articles/new` and `/admin/cms/articles/:id`
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ New Knowledge Base Article                         [Preview] [Save Draft]│
├────────────────────────────────────────────────────────────────────────────┤
│ Article title                                                             │
│ [____________________________________________________________________]    │
│                                                                          │
│ URL slug                                                                  │
│ [reset-your-password_______________________________________________]     │
│                                                                          │
│ Category                                                                  │
│ [Select category ▾]                                                       │
│                                                                          │
│ Article content                                                           │
│ ┌──────────────────────────────────────────────────────────────────────┐ │
│ │ Formatting toolbar                                                    │ │
│ │                                                                      │ │
│ │ Write article content...                                             │ │
│ │                                                                      │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│ Publication: [Draft ▾]                         [Cancel] [Publish Article]│
└────────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Support draft, publish, edit, unpublish, and delete
according to CMS API. - Show publish state and timestamps where
available. - Sanitize rendered content. - Use confirmation for delete
and unpublish actions.
8.6 Audit activity --- `/admin/audit` (only if an API endpoint is implemented)
``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ Audit Activity                                                             │
│ Review important administrative and ticket assignment events.            │
├────────────────────────────────────────────────────────────────────────────┤
│ [Search ticket/user...] [Action ▾] [Date range ▾]                          │
├────────────────────────────────────────────────────────────────────────────┤
│ TIME          ACTOR          ACTION                 TICKET       DETAILS  │
│ 10:30 AM      Admin          Agent assigned          SUP-1021     View     │
│ 09:45 AM      Agent          Ticket reassigned       SUP-1018     View     │
└────────────────────────────────────────────────────────────────────────────┘
```
Requirements: - Do not expose audit information to customers. - Display
only fields the backend authorizes. - If no audit list API exists in the
MVP, retain audit logging internally and omit this page until an
authorized read endpoint is added.
9. Responsive Design
9.1 Tablet layout
Sidebar may collapse to icons or become a drawer.
Two-column card layouts become one or two columns depending on
available width.
Ticket details may use tabs for Conversation, Details, and History.
Tables may scroll horizontally only when necessary; prefer
responsive card rows for key workflows.
9.2 Mobile layout --- customer
``` text
┌──────────────────────────────┐
│ ☰  Support Portal       🔔   │
├──────────────────────────────┤
│ Good morning, Alex           │
│ How can we help?             │
│                              │
│ [ + Create Ticket ]          │
│ [ Browse Knowledge Base ]    │
│                              │
│ YOUR TICKETS                 │
│ ┌──────────────────────────┐ │
│ │ Open                 03  │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ In Progress           02 │ │
│ └──────────────────────────┘ │
│                              │
│ RECENT TICKETS               │
│ ┌──────────────────────────┐ │
│ │ SUP-1021                 │ │
│ │ Login issue              │ │
│ │ In Progress · High       │ │
│ │ Updated today            │ │
│ └──────────────────────────┘ │
│                              │
│ Home  Tickets  Help  Profile │
└──────────────────────────────┘
```
9.3 Mobile layout --- agent ticket detail
``` text
┌──────────────────────────────┐
│ ☰  Agent Workspace      🔔   │
├──────────────────────────────┤
│ SUP-1021 · Login issue       │
│ [In Progress ▾] [High ▾]     │
│ Assignee: [Jordan ▾]         │
├──────────────────────────────┤
│ CONVERSATION                 │
│                              │
│ Customer message...          │
│                              │
│ Agent reply...               │
│                              │
├──────────────────────────────┤
│ [Public reply ▾]             │
│ [Write a response...       ] │
│ [Attach]          [Send]     │
├──────────────────────────────┤
│ Ticket details               │
│ Customer · Category · History│
└──────────────────────────────┘
```
9.4 Responsive breakpoints
Use consistent breakpoints (adjust if the actual design requires it): -
Mobile: below `640px` - Tablet: `640px` to `1023px` - Desktop: `1024px`
and above - Wide desktop: `1440px` and above
Required viewport checks: - Mobile: `390x844` - Tablet: `768x1024` -
Desktop: `1280x800` - Wide desktop: `1440x900`
10. Shared Component Library
Build reusable components rather than styling each page independently.
10.1 Layout components
`AppShell`
`Sidebar`
`MobileDrawer`
`TopBar`
`PageHeader`
`Breadcrumbs`
`MainContent`
10.2 Data display components
`StatCard`
`StatusBadge`
`PriorityBadge`
`DataTable`
`TicketListItem`
`PaginationBar`
`Timeline`
`NotificationItem`
`EmptyState`
10.3 Form components
`TextInput`
`PasswordInput`
`SelectField`
`TextAreaField`
`FileDropzone`
`SearchFilterBar`
`FormField`
`ConfirmDialog`
10.4 Feedback components
`LoadingSkeleton`
`InlineSpinner`
`ErrorBanner`
`SuccessToast`
`FieldError`
`EmptyState`
`NotFoundPage`
`AccessDeniedPage`
Use consistent component APIs, spacing, keyboard behavior, and
validation styles.
11. Suggested Frontend Folder Structure
``` text
frontend/src/
├── api/
│   ├── client.js
│   ├── auth.js
│   ├── tickets.js
│   ├── categories.js
│   ├── notifications.js
│   ├── knowledgeBase.js
│   └── admin.js
├── assets/
├── components/
│   ├── layout/
│   │   ├── AppShell.jsx
│   │   ├── Sidebar.jsx
│   │   ├── MobileDrawer.jsx
│   │   └── TopBar.jsx
│   ├── common/
│   │   ├── PageHeader.jsx
│   │   ├── StatusBadge.jsx
│   │   ├── PriorityBadge.jsx
│   │   ├── StatCard.jsx
│   │   ├── DataTable.jsx
│   │   ├── EmptyState.jsx
│   │   ├── LoadingSkeleton.jsx
│   │   ├── ErrorBanner.jsx
│   │   ├── ConfirmDialog.jsx
│   │   └── PaginationBar.jsx
│   ├── tickets/
│   │   ├── TicketForm.jsx
│   │   ├── TicketConversation.jsx
│   │   ├── TicketReplyComposer.jsx
│   │   ├── TicketHistoryTimeline.jsx
│   │   └── FileDropzone.jsx
│   └── notifications/
│       ├── NotificationBell.jsx
│       └── NotificationPanel.jsx
├── context/
│   └── AuthContext.jsx
├── hooks/
├── layouts/
│   ├── PublicLayout.jsx
│   ├── CustomerLayout.jsx
│   ├── AgentLayout.jsx
│   └── AdminLayout.jsx
├── pages/
│   ├── public/
│   │   ├── KnowledgeBasePage.jsx
│   │   ├── ArticleDetailPage.jsx
│   │   ├── LoginPage.jsx
│   │   └── RegisterPage.jsx
│   ├── customer/
│   │   ├── CustomerDashboardPage.jsx
│   │   ├── CustomerTicketsPage.jsx
│   │   ├── CreateTicketPage.jsx
│   │   ├── TicketDetailPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   └── ProfilePage.jsx
│   ├── agent/
│   │   ├── AgentDashboardPage.jsx
│   │   ├── AgentQueuePage.jsx
│   │   └── AgentTicketDetailPage.jsx
│   └── admin/
│       ├── AdminDashboardPage.jsx
│       ├── AdminUsersPage.jsx
│       ├── AdminCategoriesPage.jsx
│       ├── AdminCmsArticlesPage.jsx
│       ├── AdminCmsEditorPage.jsx
│       └── AdminAuditPage.jsx
├── routes/
│   ├── AppRoutes.jsx
│   └── ProtectedRoute.jsx
├── styles/
│   └── tokens.css
├── App.jsx
└── main.jsx
```
This is a suggested organization. Keep or rename files to match the
actual repository conventions; do not create empty pages for features
outside the agreed scope.
12. CSS Design Tokens
Place shared design tokens in `frontend/src/styles/tokens.css` and
import them into the global stylesheet.
``` css
:root {
  --color-brand-950: #102A43;
  --color-brand-900: #163A5F;
  --color-brand-700: #176B87;

  --color-primary-600: #0F8B8D;
  --color-primary-700: #0B7476;
  --color-primary-100: #D9F3F0;

  --color-accent-500: #F4A261;

  --color-page-bg: #F4F7FA;
  --color-surface: #FFFFFF;
  --color-surface-muted: #EAF0F5;
  --color-border: #D8E1E8;

  --color-text-primary: #172B4D;
  --color-text-secondary: #526579;
  --color-text-muted: #718096;

  --color-success: #16845B;
  --color-success-bg: #E4F5EC;
  --color-warning: #A65D00;
  --color-warning-bg: #FFF2D9;
  --color-danger: #B42318;
  --color-danger-bg: #FDECEC;
  --color-info: #245EA8;
  --color-info-bg: #EAF2FF;

  --radius-control: 8px;
  --radius-card: 12px;
  --radius-dialog: 16px;

  --shadow-popover: 0 8px 24px rgba(16, 42, 67, 0.12);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  --font-sans: Inter, ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;
}
```
Example usage:
``` css
body {
  margin: 0;
  font-family: var(--font-sans);
  color: var(--color-text-primary);
  background: var(--color-page-bg);
}

.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: var(--space-6);
}

.button-primary {
  color: #fff;
  background: var(--color-primary-600);
  border: 1px solid var(--color-primary-600);
  border-radius: var(--radius-control);
}

.button-primary:hover {
  background: var(--color-primary-700);
}
```
13. Interaction & State Requirements
Every page must define these states where applicable:
Loading: Use skeletons for page content and a spinner for a
small action.
Empty: Explain why there is no content and provide a relevant
next action.
Error: Show a readable message and retry action where safe.
Success: Confirm completed actions using a toast or inline
message.
Disabled: Make unavailable actions visually and programmatically
disabled.
Confirmation: Confirm destructive actions such as deleting an
article or changing a user's access.
Validation: Show field-level errors and preserve valid user
input.
Unauthorized: Show an access-denied page or redirect without
exposing protected data.
Interaction rules: - All controls must be keyboard accessible. - Inputs
must have visible labels, not placeholder-only labels. - Buttons must
have clear action names. - Provide visible focus indicators. - Do not
use color as the only way to communicate status. - Use semantic headings
and table headers. - Respect reduced-motion preferences. - Keep dialogs
focus-trapped and return focus to the triggering control when closed.
14. API and Scope Alignment
The frontend must use the documented FastAPI endpoints and permissions.
Customer pages must only display the signed-in customer's tickets
and public messages.
Agent pages must enforce agent/admin permissions and display
internal notes only to authorized staff.
Admin pages must enforce admin permissions.
Knowledge Base public pages must show published articles only.
Notifications must be scoped to the current user.
Attachment downloads must use the authorized download endpoint;
never expose the private upload directory.
Dashboard figures must be sourced from APIs or derived from
authorized data. Do not use hardcoded values outside clearly labeled
mockups.
The audit activity page requires a read endpoint. If no such
endpoint is included in the MVP API specification, do not expose a
frontend audit page yet.
Do not add SLA timers, live chat, WebSockets, email, social login,
or other features unless they are separately approved and
implemented.
15. Frontend Implementation Order
Implement the UI in this order to reduce rework:
Design tokens, typography, buttons, inputs, badges, cards, and
responsive shell.
Public Knowledge Base, article detail, login, and registration.
Authentication context, protected routes, and role-specific
navigation.
Customer dashboard, ticket list, create-ticket form, and ticket
detail.
Agent dashboard, inbox queue, and agent ticket detail.
Admin dashboard, user management, category management, and CMS
pages.
Notification panel and notifications page.
Loading, empty, error, success, and confirmation states on every
relevant page.
Mobile/tablet refinements and accessibility checks.
Playwright tests for all role journeys and responsive layouts.
16. UI Acceptance Checklist
[ ] The portal uses the Midnight Navy + Teal + Soft Cloud palette
consistently.
[ ] Customer, Agent, and Admin have distinct role-specific
navigation and dashboards.
[ ] All agreed public and authenticated pages are implemented.
[ ] Every screen has a clear page title, hierarchy, and primary
action.
[ ] Ticket status and priority are consistently labeled and
color-coded.
[ ] Agent public replies and internal notes are unmistakably
different.
[ ] Customer users never see internal notes or admin/agent-only
controls.
[ ] Tables, forms, dialogs, notifications, and file upload controls
are reusable.
[ ] Loading, empty, error, success, disabled, and confirmation
states are designed.
[ ] Layouts work at `390x844`, `768x1024`, `1280x800`, and
`1440x900`.
[ ] Keyboard navigation, focus indicators, labels, and contrast are
checked.
[ ] All displayed information and actions match actual backend APIs
and RBAC permissions.
[ ] Playwright tests cover the main customer, agent, and admin
journeys.
17. Final Design Recommendation
Use Midnight Navy + Teal + Soft Cloud as the single product theme.
Keep the overall experience bright and calm, with a navy navigation
shell, white content surfaces, teal primary actions, and restrained
semantic status colors.
The strongest visual differentiator should be the agent inbox-style
queue, supported by a clean customer help center and an operational
admin console. This gives the project a recognizable product identity
instead of looking like a generic CRUD dashboard.
Treat the wireframes as structural guidance. During implementation,
preserve the information hierarchy and workflows, then refine spacing,
typography, responsive behavior, and component details consistently.