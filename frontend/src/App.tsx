import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { ArticleDetailPage, KnowledgeBasePage } from "./pages/PublicPages";
import {
  CreateTicketPage,
  CustomerDashboard,
  CustomerTicketsPage,
  NotificationsPage,
  TicketDetailPage,
} from "./pages/CustomerPages";
import {
  AgentDashboard,
  AgentQueuePage,
  AgentTicketDetailPage,
} from "./pages/AgentPages";
import {
  AdminCategoriesPage,
  AdminCmsPage,
  AdminDashboard,
  AdminUsersPage,
} from "./pages/AdminPages";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/kb" replace />} />
        <Route path="/kb" element={<KnowledgeBasePage />} />
        <Route path="/kb/:slug" element={<ArticleDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/access-denied" element={<div className="standalone-state"><h1>Access denied</h1><p>Your account does not have permission to view this page.</p><a href="/kb">Back to knowledge base</a></div>} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route element={<ProtectedRoute roles={["customer"]} />}>
              <Route path="/customer" element={<CustomerDashboard />} />
              <Route path="/tickets" element={<CustomerTicketsPage />} />
              <Route path="/tickets/new" element={<CreateTicketPage />} />
              <Route path="/tickets/:id" element={<TicketDetailPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["agent", "admin"]} />}>
              <Route path="/agent" element={<AgentDashboard />} />
              <Route path="/agent/queue" element={<AgentQueuePage />} />
              <Route path="/agent/tickets/:id" element={<AgentTicketDetailPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["admin"]} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/categories" element={<AdminCategoriesPage />} />
              <Route path="/admin/cms" element={<AdminCmsPage />} />
            </Route>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/kb" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
