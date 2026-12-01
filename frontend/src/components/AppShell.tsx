import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bell, LifeBuoy, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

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
    ["My Queue", "/agent/queue"],
    ["Knowledge Base", "/kb"],
    ["Notifications", "/notifications"],
  ],
  admin: [
    ["Overview", "/admin"],
    ["Users", "/admin/users"],
    ["Categories", "/admin/categories"],
    ["Knowledge Base", "/admin/cms"],
    ["Notifications", "/notifications"],
  ],
};

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!user) return null;

  const signOut = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link className="brand" to="/" onClick={() => setOpen(false)}>
            <LifeBuoy size={22} />
            <span>AssistFlow</span>
          </Link>
          <button className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <nav className="side-nav" aria-label="Primary navigation">
          {navigationByRole[user.role].map(([label, route]) => (
            <NavLink key={route} to={route} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="signout" onClick={signOut}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>
      {open && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <Link className="icon-button" to="/notifications" aria-label="Notifications">
            <Bell size={19} />
          </Link>
          <div className="profile-pill">
            <div className="avatar">{user.full_name.slice(0, 1).toUpperCase()}</div>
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
    </div>
  );
}
