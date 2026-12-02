
import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";

const LoginPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.LoginPage })),
);

const RegisterPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.RegisterPage })),
);

const KnowledgeBasePage = lazy(() =>
  import("./pages/PublicPages").then((m) => ({ default: m.KnowledgeBasePage })),
);

const ArticleDetailPage = lazy(() =>
  import("./pages/PublicPages").then((m) => ({ default: m.ArticleDetailPage })),
);

const CustomerDashboard = lazy(() =>
  import("./pages/CustomerPages").then((m) => ({ default: m.CustomerDashboard })),
);

const CustomerTicketsPage = lazy(() =>
  import("./pages/CustomerPages").then((m) => ({ default: m.CustomerTicketsPage })),
);

const CreateTicketPage = lazy(() =>
  import("./pages/CustomerPages").then((m) => ({ default: m.CreateTicketPage })),
);

const TicketDetailPage = lazy(() =>
  import("./pages/CustomerPages").then((m) => ({ default: m.TicketDetailPage })),
);

const NotificationsPage = lazy(() =>
  import("./pages/CustomerPages").then((m) => ({ default: m.NotificationsPage })),
);

const AgentDashboard = lazy(() =>
  import("./pages/AgentPages").then((m) => ({ default: m.AgentDashboard })),
);

const AgentQueuePage = lazy(() =>
  import("./pages/AgentPages").then((m) => ({ default: m.AgentQueuePage })),
);

const AgentTicketDetailPage = lazy(() =>
  import("./pages/AgentPages").then((m) => ({ default: m.AgentTicketDetailPage })),
);

const AdminDashboard = lazy(() =>
  import("./pages/AdminPages").then((m) => ({ default: m.AdminDashboard })),
);

const AdminUsersPage = lazy(() =>
  import("./pages/AdminPages").then((m) => ({ default: m.AdminUsersPage })),
);

const AdminCategoriesPage = lazy(() =>
  import("./pages/AdminPages").then((m) => ({ default: m.AdminCategoriesPage })),
);

const AdminCmsPage = lazy(() =>
  import("./pages/AdminPages").then((m) => ({ default: m.AdminCmsPage })),
);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="page-loading" role="status">
            Loading...
          </div>
        }
      >
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Navigate to="/kb" replace />} />
          <Route path="/kb" element={<KnowledgeBasePage />} />
          <Route path="/kb/:slug" element={<ArticleDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/access-denied"
            element={
              <div className="standalone-state">
                <h1>Access denied</h1>
                <p>
                  Your account does not have permission to view this page.
                </p>
                <a href="/kb">Back to knowledge base</a>
              </div>
            }
          />

          {/* Authentication required */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>

              {/* Customer only */}
              <Route element={<ProtectedRoute roles={["customer"]} />}>
                <Route path="/customer" element={<CustomerDashboard />} />
                <Route path="/tickets" element={<CustomerTicketsPage />} />
                <Route path="/tickets/new" element={<CreateTicketPage />} />
                <Route path="/tickets/:id" element={<TicketDetailPage />} />
              </Route>

              {/* Agent only */}
              <Route element={<ProtectedRoute roles={["agent"]} />}>
                <Route path="/agent" element={<AgentDashboard />} />
                <Route path="/agent/queue" element={<AgentQueuePage />} />
                <Route
                  path="/agent/tickets/:id"
                  element={<AgentTicketDetailPage />}
                />
              </Route>

              {/* Admin only */}
              <Route element={<ProtectedRoute roles={["admin"]} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route
                  path="/admin/categories"
                  element={<AdminCategoriesPage />}
                />
                <Route path="/admin/cms" element={<AdminCmsPage />} />
              </Route>

              {/* All authenticated roles */}
              <Route
                path="/notifications"
                element={<NotificationsPage />}
              />

            </Route>
          </Route>

          {/* Unknown routes */}
          <Route path="*" element={<Navigate to="/kb" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
