import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api } from "../api/client";
import type { Attachment, Notification, Ticket, TicketHistory, TicketMessage } from "../types";
import { Pagination } from "../components/Pagination";
import { ErrorBanner, SuccessToast } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{status.replace("_", " ")}</span>;
}

export function CustomerDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [statusTotals, setStatusTotals] = useState({ open: 0, in_progress: 0, resolved: 0 });
  useEffect(() => {
    api.get<{ total_tickets: number; open: number; in_progress: number; resolved: number }>("/api/v1/dashboard/customer")
      .then((response) => {
        setTotal(response.data.total_tickets);
        setStatusTotals({
          open: response.data.open,
          in_progress: response.data.in_progress,
          resolved: response.data.resolved,
        });
      })
      .catch(() => setTickets([]));
    api.get<{ items: Ticket[] }>("/api/v1/tickets/my", { params: { limit: 5 } })
      .then((response) => setTickets(response.data.items))
      .catch(() => setTickets([]));
  }, []);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Customer workspace</p><h1>Good morning</h1><p>What can we help you with today?</p></div><Link className="button-primary" to="/tickets/new"><Plus size={17}/> Create ticket</Link></div>
      <div className="stat-grid">
        <article className="stat-card"><span>Open</span><strong>{statusTotals.open}</strong></article>
        <article className="stat-card"><span>In progress</span><strong>{statusTotals.in_progress}</strong></article>
        <article className="stat-card"><span>Resolved</span><strong>{statusTotals.resolved}</strong></article>
      </div>
      <section className="panel"><div className="panel-header"><h2>Recent tickets</h2><Link className="text-link" to="/tickets">View all</Link></div>
        {tickets.length ? <div className="ticket-list">{tickets.slice(0, 5).map((ticket) => <Link className="ticket-row" key={ticket.id} to={`/tickets/${ticket.id}`}><strong>{ticket.ticket_code}</strong><span>{ticket.subject}</span><StatusBadge status={ticket.status}/></Link>)}</div> : <div className="empty-state"><h3>No tickets yet</h3><p>Create a ticket to get support.</p></div>}
      </section>
    </div>
  );
}

export function CustomerTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  useEffect(() => {
    api.get<{ items: Ticket[]; pagination: { total_pages: number } }>("/api/v1/tickets/my", {
      params: { q: query || undefined, status: statusFilter || undefined, page, limit: 20 },
    }).then((response) => {
      setTickets(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    });
  }, [query, statusFilter, page]);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Your support</p><h1>My tickets</h1><p>Track your requests and latest updates.</p></div><Link className="button-primary" to="/tickets/new"><Plus size={17}/> New ticket</Link></div>
      <div className="toolbar"><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search ticket ID or subject..." /><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div>
      {tickets.length ? <><div className="ticket-table"><div className="ticket-table-head"><span>Ticket</span><span>Subject</span><span>Status</span><span>Priority</span></div>{tickets.map((ticket) => <Link className="ticket-table-row" key={ticket.id} to={`/tickets/${ticket.id}`}><strong>{ticket.ticket_code}</strong><span>{ticket.subject}</span><StatusBadge status={ticket.status}/><span>{ticket.priority}</span></Link>)}</div><Pagination page={page} totalPages={totalPages} onPageChange={setPage}/></> : <div className="empty-state"><h3>No matching tickets</h3><p>Try another search or create a ticket.</p></div>}
    </div>
  );
}

export function CreateTicketPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { api.get("/api/v1/categories").then((response) => setCategories(response.data)); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await api.post<Ticket>("/api/v1/tickets", { subject, description, category_id: Number(categoryId), priority });
      navigate(`/tickets/${response.data.id}`);
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to create the ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Support request</p><h1>Create a ticket</h1><p>Tell us what happened.</p></div></div>
      <form className="form-panel" onSubmit={submit}>
        {error && <div className="error-banner">{error}</div>}
        <label htmlFor="ticket-subject">Subject</label>
        <input id="ticket-subject" value={subject} onChange={(event) => setSubject(event.target.value)} required />
        <div className="form-grid">
          <div><label htmlFor="ticket-category">Category</label><select id="ticket-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
          <div><label htmlFor="ticket-priority">Priority</label><select id="ticket-priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
        </div>
        <label htmlFor="ticket-description">Description</label>
        <textarea id="ticket-description" rows={7} value={description} onChange={(event) => setDescription(event.target.value)} required />
        <div className="form-actions"><Link className="button-secondary" to="/tickets">Cancel</Link><button className="button-primary" disabled={submitting}>{submitting ? "Submitting..." : "Submit ticket"}</button></div>
      </form>
    </div>
  );
}

export function TicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState<(Ticket & { messages: TicketMessage[]; history: TicketHistory[] }) | null>(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [success, setSuccess] = useState("");

  const load = () => {
    if (!id) return;
    Promise.all([
      api.get(`/api/v1/tickets/${id}`),
      api.get<Attachment[]>(`/api/v1/tickets/${id}/attachments`),
    ]).then(([ticketResponse, attachmentsResponse]) => {
      setTicket(ticketResponse.data);
      setAttachments(attachmentsResponse.data);
    }).catch(() => setError("Ticket not found or inaccessible."));
  };
  useEffect(() => { void load(); }, [id]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim() || !id) return;
    await api.post(`/api/v1/tickets/${id}/messages`, { body: reply, is_internal_note: false });
    setReply("");
    load();
  };

  const uploadAttachment = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !uploadFile) return;
    setError("");
    const form = new FormData();
    form.append("file", uploadFile);
    try {
      const response = await api.post<Attachment>(`/api/v1/tickets/${id}/attachments`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAttachments((current) => [...current, response.data]);
      setUploadFile(null);
      setSuccess("Attachment uploaded.");
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to upload attachment.");
    }
  };

  const downloadAttachment = async (attachment: Attachment) => {
    const response = await api.get(`/api/v1/attachments/${attachment.id}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = attachment.original_filename;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  if (error) return <div className="empty-state"><h2>{error}</h2><Link to="/tickets">Back to tickets</Link></div>;
  if (!ticket) return <div className="loading-card">Loading ticket...</div>;
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">{ticket.ticket_code}</p><h1>{ticket.subject}</h1></div><Link className="button-secondary" to="/tickets">Back</Link></div>
      <div className="detail-grid">
        <section className="panel conversation">
          <h2>Conversation</h2>
          {ticket.messages.length ? ticket.messages.map((message) => <article key={message.id} className="message"><strong>Support conversation</strong><p>{message.body}</p></article>) : <div className="empty-state compact-empty"><p>No replies yet.</p></div>}
          <form className="reply-form" onSubmit={send}><textarea rows={4} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a reply..." /><button className="button-primary">Send reply</button></form>
        </section>
        <aside className="panel ticket-info"><h2>Ticket information</h2><dl><dt>Status</dt><dd><StatusBadge status={ticket.status}/></dd><dt>Priority</dt><dd>{ticket.priority}</dd><dt>Category</dt><dd>{ticket.category_id}</dd><dt>Assigned agent</dt><dd>{ticket.assigned_agent_name || "Unassigned"}</dd></dl><h3>History</h3>{ticket.history.map((item) => <div className="timeline-item" key={item.id}>{item.old_status || "Created"} → {item.new_status}</div>)}</aside>
      </div>
      <section className="panel attachments-panel">
        <h2>Attachments</h2>
        <ErrorBanner message={error}/>
        <SuccessToast message={success}/>
        {attachments.length ? attachments.map((attachment) => (
          <button className="attachment-row" key={attachment.id} type="button" onClick={() => void downloadAttachment(attachment)}>
            {attachment.original_filename} · {Math.ceil(attachment.file_size_bytes / 1024)} KB
          </button>
        )) : <p className="muted">No attachments added in this session.</p>}
        <form className="attachment-upload" onSubmit={uploadAttachment}>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.txt" onChange={(event) => setUploadFile(event.target.files?.[0] || null)} />
          <button className="button-primary" disabled={!uploadFile}>Upload attachment</button>
        </form>
      </section>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");
  const load = () => api.get<{ items: Notification[]; unread_count: number; pagination: { total_pages: number } }>("/api/v1/notifications", { params: { page, limit: 20 } }).then((response) => { setNotifications(response.data.items); setUnreadCount(response.data.unread_count); setTotalPages(response.data.pagination.total_pages); });
  useEffect(() => { void load(); }, [page]);
  const markAll = async () => { await api.post("/api/v1/notifications/read-all"); load(); };
  const openNotification = async (item: Notification) => {
    try {
      if (!item.is_read) await api.patch(`/api/v1/notifications/${item.id}/read`);
      await load();
      if (item.ticket_id) {
        if (user?.role === "agent" || user?.role === "admin") {
          navigate(`/agent/tickets/${item.ticket_id}`);
        } else {
          navigate(`/tickets/${item.ticket_id}`);
        }
      }
    } catch {
      setError("Unable to update notification.");
    }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">{unreadCount} unread</p><h1>Notifications</h1></div><button className="button-secondary" onClick={markAll}>Mark all as read</button></div>
      <ErrorBanner message={error}/>
      <section className="panel notification-list">{notifications.length ? notifications.map((item) => <button key={item.id} className={`notification-row ${item.is_read ? "" : "unread"}`} onClick={() => void openNotification(item)}><span className="notification-dot"/><div><strong>{item.title}</strong><p>{item.message}</p></div></button>) : <div className="empty-state"><h3>No notifications</h3><p>You are all caught up.</p></div>}<Pagination page={page} totalPages={totalPages} onPageChange={setPage}/></section>
    </div>
  );
}
