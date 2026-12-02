import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api } from "../api/client";
import type { Attachment, Ticket, TicketDetail } from "../types";
import { Pagination } from "../components/Pagination";
import { ErrorBanner, SuccessToast } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{status.replace("_", " ")}</span>;
}

function getApiErrorMessage(caught: unknown, fallback: string): string {
  return (
    (caught as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
      ?.message || fallback
  );
}

export function CustomerDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [statusTotals, setStatusTotals] = useState({ open: 0, in_progress: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardRes, ticketsRes] = await Promise.all([
        api.get<{ total_tickets: number; open: number; in_progress: number; resolved: number }>(
          "/api/v1/dashboard/customer",
        ),
        api.get<{ items: Ticket[] }>("/api/v1/tickets/my", { params: { limit: 5 } }),
      ]);
      setTotal(dashboardRes.data.total_tickets);
      setStatusTotals({
        open: dashboardRes.data.open,
        in_progress: dashboardRes.data.in_progress,
        resolved: dashboardRes.data.resolved,
      });
      setTickets(ticketsRes.data.items);
    } catch {
      setError("Unable to load your support overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Customer workspace</p>
          <h1>Support overview</h1>
          <p>Create requests and track your support progress.</p>
        </div>
        <Link className="button-primary" to="/tickets/new">
          <Plus size={17} /> Create ticket
        </Link>
      </div>
      {error && (
        <div className="error-banner" role="alert">
          {error}{" "}
          <button className="button-secondary compact" type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      )}
      <div className="stat-grid">
        <article className="stat-card">
          <span>Total tickets</span>
          <strong>{total}</strong>
        </article>
        <article className="stat-card">
          <span>Open</span>
          <strong>{statusTotals.open}</strong>
        </article>
        <article className="stat-card">
          <span>In progress</span>
          <strong>{statusTotals.in_progress}</strong>
        </article>
        <article className="stat-card">
          <span>Resolved</span>
          <strong>{statusTotals.resolved}</strong>
        </article>
      </div>
      <section className="panel">
        <div className="panel-header">
          <h2>Recent tickets</h2>
          <Link className="text-link" to="/tickets">
            View all
          </Link>
        </div>
        {loading ? (
          <div className="loading-card" role="status">
            Loading recent tickets...
          </div>
        ) : tickets.length ? (
          <div className="ticket-list">
            {tickets.slice(0, 5).map((ticket) => (
              <Link className="ticket-row" key={ticket.id} to={`/tickets/${ticket.id}`}>
                <strong>{ticket.ticket_code}</strong>
                <span>{ticket.subject}</span>
                <StatusBadge status={ticket.status} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No tickets yet</h3>
            <p>Create a ticket to get support.</p>
          </div>
        )}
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<{ items: Ticket[]; pagination: { total_pages: number } }>(
        "/api/v1/tickets/my",
        {
          params: { q: query || undefined, status: statusFilter || undefined, page, limit: 20 },
        },
      );
      setTickets(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    } catch {
      setError("Unable to load your tickets.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Your support</p>
          <h1>My tickets</h1>
          <p>Track your requests and latest updates.</p>
        </div>
        <Link className="button-primary" to="/tickets/new">
          <Plus size={17} /> New ticket
        </Link>
      </div>
      <div className="toolbar">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search ticket ID or subject..."
        />
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      {error ? (
        <div className="empty-state" role="alert">
          <h3>Tickets unavailable</h3>
          <p>{error}</p>
          <button className="button-secondary" type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="loading-card" role="status">
          Loading tickets...
        </div>
      ) : tickets.length ? (
        <>
          <div className="ticket-table">
            <div className="ticket-table-head">
              <span>Ticket</span>
              <span>Subject</span>
              <span>Status</span>
              <span>Priority</span>
            </div>
            {tickets.map((ticket) => (
              <Link className="ticket-table-row" key={ticket.id} to={`/tickets/${ticket.id}`}>
                <strong>{ticket.ticket_code}</strong>
                <span>{ticket.subject}</span>
                <StatusBadge status={ticket.status} />
                <span>{ticket.priority}</span>
              </Link>
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      ) : (
        <div className="empty-state">
          <h3>No matching tickets</h3>
          <p>Try another search or create a ticket.</p>
        </div>
      )}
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
  const [categoryError, setCategoryError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const loadCategories = async () => {
    setCategoriesLoading(true);
    setCategoryError("");
    try {
      const response = await api.get<Array<{ id: number; name: string }>>("/api/v1/categories");
      setCategories(response.data);
      setCategoryId((current) =>
        response.data.some((category) => String(category.id) === current) ? current : "",
      );
    } catch {
      setCategoryError("Active categories could not be loaded.");
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await api.post<Ticket>("/api/v1/tickets", {
        subject,
        description,
        category_id: Number(categoryId),
        priority,
      });
      navigate(`/tickets/${response.data.id}`);
    } catch (caught) {
      setError(getApiErrorMessage(caught, "Unable to create the ticket."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Support request</p>
          <h1>Create a ticket</h1>
          <p>Tell us what happened.</p>
        </div>
      </div>
      <form className="form-panel" onSubmit={submit}>
        <ErrorBanner message={error} />
        {categoryError && (
          <div className="error-banner" role="alert">
            {categoryError}{" "}
            <button
              className="button-secondary compact"
              type="button"
              onClick={() => void loadCategories()}
            >
              Retry
            </button>
          </div>
        )}
        <label htmlFor="ticket-subject">Subject</label>
        <input
          id="ticket-subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          required
        />
        <div className="form-grid">
          <div>
            <label htmlFor="ticket-category">Category</label>
            <select
              id="ticket-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              required
              disabled={categoriesLoading || Boolean(categoryError)}
            >
              <option value="">
                {categoriesLoading
                  ? "Loading categories..."
                  : categories.length
                    ? "Select category"
                    : "No active categories available"}
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {!categoriesLoading && !categoryError && !categories.length && (
              <>
                <p className="muted" role="status">
                  No active ticket categories are available. Please contact support.
                </p>
                <button
                  className="button-secondary compact"
                  type="button"
                  onClick={() => void loadCategories()}
                >
                  Refresh categories
                </button>
              </>
            )}
          </div>
          <div>
            <label htmlFor="ticket-priority">Priority</label>
            <select
              id="ticket-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <label htmlFor="ticket-description">Description</label>
        <textarea
          id="ticket-description"
          rows={7}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          required
        />
        <div className="form-actions">
          <Link className="button-secondary" to="/tickets">
            Cancel
          </Link>
          <button
            className="button-primary"
            disabled={
              submitting || categoriesLoading || Boolean(categoryError) || !categories.length || !categoryId
            }
          >
            {submitting ? "Submitting..." : "Submit ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function TicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [reply, setReply] = useState("");
  const [loadError, setLoadError] = useState("");
  const [replyError, setReplyError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [success, setSuccess] = useState("");
  const [replying, setReplying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoadError("");
    try {
      const ticketResponse = await api.get<TicketDetail>(`/api/v1/tickets/${id}`);
      setTicket(ticketResponse.data);
      if (Array.isArray(ticketResponse.data.attachments)) {
        setAttachments(ticketResponse.data.attachments);
      } else {
        const attachmentsResponse = await api.get<Attachment[]>(`/api/v1/tickets/${id}/attachments`);
        setAttachments(attachmentsResponse.data);
      }
    } catch {
      setLoadError("Ticket not found or inaccessible.");
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim() || !id || replying) return;
    setReplying(true);
    setReplyError("");
    setSuccess("");
    try {
      await api.post(`/api/v1/tickets/${id}/messages`, { body: reply, is_internal_note: false });
      setReply("");
      setSuccess("Reply sent.");
      await load();
    } catch (caught) {
      setReplyError(getApiErrorMessage(caught, "Unable to send reply."));
    } finally {
      setReplying(false);
    }
  };

  const uploadAttachment = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !uploadFile || uploading) return;
    setAttachmentError("");
    setSuccess("");
    setUploading(true);
    const form = new FormData();
    form.append("file", uploadFile);
    try {
      const response = await api.post<Attachment>(`/api/v1/tickets/${id}/attachments`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAttachments((current) => [...current, response.data]);
      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccess("Attachment uploaded.");
    } catch (caught) {
      setAttachmentError(getApiErrorMessage(caught, "Unable to upload attachment."));
    } finally {
      setUploading(false);
    }
  };

  const downloadAttachment = async (attachment: Attachment) => {
    setAttachmentError("");
    try {
      const response = await api.get(`/api/v1/attachments/${attachment.id}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.original_filename;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (caught) {
      setAttachmentError(getApiErrorMessage(caught, "Unable to download attachment."));
    }
  };

  if (loadError) {
    return (
      <div className="empty-state" role="alert">
        <h2>{loadError}</h2>
        <Link to="/tickets">Back to tickets</Link>
      </div>
    );
  }
  if (!ticket) return <div className="loading-card" role="status">Loading ticket...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">{ticket.ticket_code}</p>
          <h1>{ticket.subject}</h1>
        </div>
        <Link className="button-secondary" to="/tickets">
          Back
        </Link>
      </div>
      <div className="detail-grid">
        <section className="panel conversation">
          <div className="ticket-description-box">
            <h3>Description</h3>
            <p>{ticket.description}</p>
          </div>
          <h2>Conversation</h2>
          <ErrorBanner message={replyError} />
          {ticket.messages.length ? (
            ticket.messages.map((message) => (
              <article key={message.id} className="message">
                <strong>Support conversation</strong>
                <p>{message.body}</p>
              </article>
            ))
          ) : (
            <div className="empty-state compact-empty">
              <p>No replies yet.</p>
            </div>
          )}
          <form className="reply-form" onSubmit={send}>
            <textarea
              rows={4}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="Write a reply..."
            />
            <button className="button-primary" type="submit" disabled={replying || !reply.trim()}>
              {replying ? "Sending..." : "Send reply"}
            </button>
          </form>
        </section>
        <aside className="panel ticket-info">
          <h2>Ticket information</h2>
          <dl>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={ticket.status} />
            </dd>
            <dt>Priority</dt>
            <dd>{ticket.priority}</dd>
            <dt>Category</dt>
            <dd>{ticket.category_name || `Category ${ticket.category_id}`}</dd>
            <dt>Assigned agent</dt>
            <dd>{ticket.assigned_agent_name || "Unassigned"}</dd>
            <dt>Created</dt>
            <dd>{new Date(ticket.created_at).toLocaleString()}</dd>
            <dt>Last updated</dt>
            <dd>{new Date(ticket.updated_at).toLocaleString()}</dd>
          </dl>
          <h3>Tracking timeline</h3>
          {ticket.history.map((item) => (
            <div className="timeline-item" key={item.id}>
              <strong>{item.new_status.replace("_", " ")}</strong>
              <span>{new Date(item.created_at).toLocaleString()}</span>
              {item.note && <p>{item.note}</p>}
              {item.changed_by_name && <small>By {item.changed_by_name}</small>}
            </div>
          ))}
        </aside>
      </div>
      <section className="panel attachments-panel">
        <h2>Attachments</h2>
        <ErrorBanner message={attachmentError} />
        <SuccessToast message={success} />
        {attachments.length ? (
          attachments.map((attachment) => (
            <button
              className="attachment-row"
              key={attachment.id}
              type="button"
              onClick={() => void downloadAttachment(attachment)}
            >
              {attachment.original_filename} · {Math.ceil(attachment.file_size_bytes / 1024)} KB
            </button>
          ))
        ) : (
          <p className="muted">No attachments uploaded.</p>
        )}
        <form className="attachment-upload" onSubmit={uploadAttachment}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.docx,.txt"
            onChange={(event) => {
              setAttachmentError("");
              setUploadFile(event.target.files?.[0] || null);
            }}
          />
          <button className="button-primary" disabled={!uploadFile || uploading}>
            {uploading ? "Uploading..." : "Upload attachment"}
          </button>
        </form>
      </section>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<
    Array<{
      id: number;
      ticket_id: number | null;
      type: string;
      title: string;
      message: string;
      is_read: boolean;
      created_at: string;
    }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<{
        items: typeof notifications;
        unread_count: number;
        pagination: { total_pages: number };
      }>("/api/v1/notifications", {
        params: {
          unread_only: unreadOnly || undefined,
          page,
          limit: 20,
        },
      });
      setNotifications(response.data.items);
      setUnreadCount(response.data.unread_count);
      setTotalPages(response.data.pagination.total_pages);
      window.dispatchEvent(new Event("assistflow:notifications-updated"));
    } catch {
      setError("Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const markAll = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setError("");
    try {
      await api.post("/api/v1/notifications/read-all");
      await load();
    } catch {
      setError("Unable to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const openNotification = async (item: (typeof notifications)[number]) => {
    setError("");
    try {
      if (!item.is_read) {
        await api.patch(`/api/v1/notifications/${item.id}/read`);
      }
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
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">{unreadCount} unread</p>
          <h1>Notifications</h1>
        </div>
        <button
          className="button-secondary"
          type="button"
          onClick={markAll}
          disabled={markingAll || unreadCount === 0}
        >
          {markingAll ? "Updating..." : "Mark all as read"}
        </button>
      </div>
      <div className="toolbar">
        <label className="checkbox-filter">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(event) => {
              setUnreadOnly(event.target.checked);
              setPage(1);
            }}
          />
          Unread only
        </label>
      </div>
      <ErrorBanner message={error} />
      <section className="panel notification-list">
        {loading ? (
          <div className="loading-card" role="status">
            Loading notifications...
          </div>
        ) : notifications.length ? (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`notification-row ${item.is_read ? "" : "unread"}`}
              onClick={() => void openNotification(item)}
            >
              <span className="notification-dot" />
              <div>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small className="muted">{new Date(item.created_at).toLocaleString()}</small>
              </div>
            </button>
          ))
        ) : (
          <div className="empty-state">
            <h3>{unreadOnly ? "No unread notifications" : "No notifications"}</h3>
            <p>You are all caught up.</p>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </section>
    </div>
  );
}
