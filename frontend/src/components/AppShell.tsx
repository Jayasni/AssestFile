
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { Bell, LifeBuoy, LogOut, Menu, X } from "lucide-react";

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { getRoleHome, isKnownRole } from "../lib/navigation";
import { ConfirmDialog } from "./Feedback";

const navigationByRole = {
  customer: [
    ["Overview", "/customer"],
    ["My Tickets", "/tickets"],
    ["Create Ticket", "/tickets/new"],
    ["Knowledge Base", "/kb"],
    ["Notifications", "/notifications"],
  ],
  agent: [
    ["Overview", "/agent"],
    ["Ticket Queue", "/agent/queue"],
    ["My Assigned Tickets", "/agent/queue?assigned_to_me=true"],
    ["Notifications", "/notifications"],
  ],
  admin: [
    ["Overview", "/admin"],
    ["Tickets", "/agent/queue"],
    ["Users", "/admin/users"],
    ["Categories", "/admin/categories"],
    ["Knowledge Base", "/admin/cms"],
    ["Notifications", "/notifications"],
  ],
};

export function AppShell() {
  const { user, logout } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Prevent outdated notification requests from updating the UI.
  const notificationRequest = useRef(0);

  const loadUnreadCount = useCallback(() => {
    const requestId = ++notificationRequest.current;

    if (!user) {
      setUnreadCount(0);
      return;
    }

    api
      .get<{ unread_count: number }>("/api/v1/notifications", {
        params: { page: 1, limit: 1 },
      })
      .then((response) => {
        if (requestId !== notificationRequest.current) return;

        if (typeof response.data?.unread_count === "number") {
          setUnreadCount(response.data.unread_count);
        }
      })
      .catch(() => {
        // Keep the existing count if a temporary API error occurs.
      });
  }, [user]);

  useEffect(() => {
    loadUnreadCount();
  }, [loadUnreadCount, location.pathname]);

  useEffect(() => {
    const handleUpdate = () => loadUnreadCount();

    window.addEventListener(
      "assistflow:notifications-updated",
      handleUpdate,
    );

    return () => {
      window.removeEventListener(
        "assistflow:notifications-updated",
        handleUpdate,
      );
    };
  }, [loadUnreadCount]);

  // No authenticated user.
  if (!user) return null;

  // Reject unknown roles.
  if (!isKnownRole(user.role)) {
    return <Navigate to="/login" replace />;
  }

  // Keep users on their own role dashboard.
 
// Keep users on their own role dashboard.
const allowedHome = getRoleHome(user.role);

const roleBasePaths = ["/admin", "/agent", "/customer"];

const isOnAnotherRoleDashboard = roleBasePaths.some(
  (path) =>
    location.pathname.startsWith(path) &&
    !location.pathname.startsWith(allowedHome),
);

if (isOnAnotherRoleDashboard) {
  return <Navigate to={allowedHome} replace />;
}


  const signOut = () => {
    notificationRequest.current++;

    logout();

    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link
            className="brand"
            to="/"
            onClick={() => setOpen(false)}
          >
            <LifeBuoy size={22} />
            <span>AssistFlow</span>
          </Link>

          <button
            className="icon-button sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="side-nav" aria-label="Primary navigation">
          {navigationByRole[user.role].map(([label, route]) => (
            <NavLink
              key={route}
              to={route}
              end={route.startsWith("/agent/queue")}
              className={({ isActive }) => {
                if (!route.startsWith("/agent/queue")) {
                  return isActive ? "active" : "";
                }

                const isMyAssignedRoute = route.includes(
                  "assigned_to_me=true",
                );

                const isMyAssignedView =
                  new URLSearchParams(location.search).get(
                    "assigned_to_me",
                  ) === "true";

                return isActive &&
                  isMyAssignedRoute === isMyAssignedView
                  ? "active"
                  : "";
              }}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <button
          className="signout"
          onClick={() => setLogoutPending(true)}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>

      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <Link
            className="icon-button notification-bell"
            to="/notifications"
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : "Notifications"
            }
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span
                className="notification-badge"
                aria-hidden="true"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>

          <div className="profile-pill">
            <div className="avatar">
              {user.full_name.slice(0, 1).toUpperCase()}
            </div>

            <div>
              <strong>{user.full_name}</strong>
              <span>{user.role}</span>
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutPending}
        title="Sign out?"
        message="You will need to sign in again to access your workspace."
        confirmLabel="Sign out"
        onCancel={() => setLogoutPending(false)}
        onConfirm={() => {
          setLogoutPending(false);
          signOut();
        }}
      />
    </div>
  );
}
