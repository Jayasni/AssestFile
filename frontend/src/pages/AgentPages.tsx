import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { Attachment, Ticket, TicketDetail } from "../types";
import { useAuth } from "../context/AuthContext";
import { Pagination } from "../components/Pagination";
import { ErrorBanner, SuccessToast } from "../components/Feedback";

function getApiErrorMessage(caught: unknown, fallback: string): string {
  return (
    (caught as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
      ?.message || fallback
  );
}

export function AgentDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [openTotal, setOpenTotal] = useState(0);
  const [resolvedTotal, setResolvedTotal] = useState(0);
  const [assignedTotal, setAssignedTotal] = useState(0);
  const [inProgressTotal, setInProgressTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardRes, urgentRes, highRes] = await Promise.all([
        api.get<{
          total_tickets: number;
          assigned: number;
          open: number;
          in_progress: number;
          resolved: number;
        }>("/api/v1/dashboard/agent"),
        api.get<{ items: Ticket[] }>("/api/v1/agent/tickets", {
          params: { priority: "urgent", limit: 4 },
        }),
        api.get<{ items: Ticket[] }>("/api/v1/agent/tickets", {
          params: { priority: "high", limit: 4 },
        }),
      ]);
      setAssignedTotal(dashboardRes.data.assigned);
      setOpenTotal(dashboardRes.data.open);
      setInProgressTotal(dashboardRes.data.in_progress);
      setResolvedTotal(dashboardRes.data.resolved);
      setTickets([...urgentRes.data.items, ...highRes.data.items].slice(0, 8));
    } catch {
      setError("Unable to load agent workload.");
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
          <p className="eyebrow">Agent workspace</p>
          <h1>Support workload</h1>
          <p>Your current support overview.</p>
        </div>
        <Link className="button-primary" to="/agent/queue">
          Open queue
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
          <span>Assigned</span>
          <strong>{assignedTotal}</strong>
        </article>
        <article className="stat-card">
          <span>Open</span>
          <strong>{openTotal}</strong>
        </article>
        <article className="stat-card">
          <span>In progress</span>
          <strong>{inProgressTotal}</strong>
        </article>
        <article className="stat-card">
          <span>Resolved</span>
          <strong>{resolvedTotal}</strong>
        </article>
      </div>
      <section className="panel">
        <div className="panel-header">
          <h2>Priority work</h2>
        </div>
        {loading ? (
          <div className="loading-card" role="status">
            Loading priority tickets...
          </div>
        ) : tickets.length ? (
          <div className="ticket-list">
            {tickets.map((ticket) => (
              <Link className="ticket-row" key={ticket.id} to={`/agent/tickets/${ticket.id}`}>
                <strong>{ticket.ticket_code}</strong>
                <span>{ticket.subject}</span>
                <span>{ticket.priority}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No high or urgent tickets</h3>
            <p>All priority requests are clear.</p>
          </div>
        )}
      </section>
    </div>
  );
}

export function AgentQueuePage() {
  const [searchParams] = useSearchParams();
  const assignedToMe = searchParams.get("assigned_to_me") === "true";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assigned, setAssigned] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<{ items: Ticket[]; pagination: { total_pages: number } }>(
        "/api/v1/agent/tickets",
        {
          params: {
            q: query || undefined,
            status: status || undefined,
            priority: priority || undefined,
            assigned: assigned === "" ? undefined : assigned === "true",
            assigned_to_me: assignedToMe || undefined,
            page,
            limit: 20,
          },
        },
      );
      setTickets(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    } catch {
      setError("Unable to load the support queue.");
    } finally {
      setLoading(false);
    }
  }, [query, status, priority, assigned, page, assignedToMe]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">Agent inbox</p>
          <h1>{assignedToMe ? "My assigned tickets" : "Ticket queue"}</h1>
          <p>{assignedToMe ? "Tickets currently assigned to you." : "Triage and manage support requests."}</p>
        </div>
      </div>
      <div className="toolbar">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search tickets..."
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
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
        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(event) => {
            setPriority(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select
          aria-label="Filter by assignment"
          value={assigned}
          onChange={(event) => {
            setAssigned(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All assignment states</option>
          <option value="true">Assigned</option>
          <option value="false">Unassigned</option>
        </select>
      </div>
      <section className="panel">
        {error ? (
          <div className="empty-state" role="alert">
            <h3>Queue unavailable</h3>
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
                <span>Priority / Assignee</span>
              </div>
              {tickets.map((ticket) => (
                <Link className="ticket-table-row" key={ticket.id} to={`/agent/tickets/${ticket.id}`}>
                  <strong>{ticket.ticket_code}</strong>
                  <span>{ticket.subject}</span>
                  <span className={`status-badge status-${ticket.status}`}>
                    {ticket.status.replace("_", " ")}
                  </span>
                  <span>
                    {ticket.priority}
                    <br />
                    <small>{ticket.assigned_agent_name || "Unassigned"}</small>
                  </span>
                </Link>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        ) : (
          <div className="empty-state">
            <h3>No matching tickets</h3>
            <p>Adjust your filters or check back later.</p>
          </div>
        )}
      </section>
    </div>
  );
}

export function AgentTicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [mode, setMode] = useState<"public" | "internal">("public");
  const [reply, setReply] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [replyError, setReplyError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [success, setSuccess] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [activeAgents, setActiveAgents] = useState<Array<{ id: number; full_name: string; role: string }>>([]);
  const [updating, setUpdating] = useState(false);
  const [replying, setReplying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    api
      .get<Array<{ id: number; full_name: string; role: string }>>("/api/v1/agent/agents/active")
      .then((response) => setActiveAgents(response.data))
      .catch(() => setActiveAgents([]));
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    setLoadError("");
    try {
      const ticketResponse = await api.get<TicketDetail>(`/api/v1/tickets/${id}`);
      setTicket(ticketResponse.data);
      setStatus(ticketResponse.data.status);
      setPriority(ticketResponse.data.priority);
      setAssignmentId(
        ticketResponse.data.assigned_agent_id ? String(ticketResponse.data.assigned_agent_id) : "",
      );
      if (Array.isArray(ticketResponse.data.attachments)) {
        setAttachments(ticketResponse.data.attachments);
      } else {
        const attachmentsResponse = await api.get<Attachment[]>(`/api/v1/tickets/${id}/attachments`);
        setAttachments(attachmentsResponse.data);
      }
    } catch {
      setLoadError("Unable to load ticket or attachments.");
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = async () => {
    if (!id || updating) return;
    setActionError("");
    setSuccess("");
    setUpdating(true);
    try {
      await api.patch(`/api/v1/agent/tickets/${id}`, {
        status,
        priority,
        note: statusNote.trim() || undefined,
      });
      setStatusNote("");
      setSuccess("Ticket updated.");
      await load();
    } catch (caught) {
      setActionError(getApiErrorMessage(caught, "Unable to update ticket."));
    } finally {
      setUpdating(false);
    }
  };

  const assignTicket = async (agentId?: number | null) => {
    if (!id || updating) return;
    setActionError("");
    setSuccess("");
    setUpdating(true);
    const targetAgentId = agentId === undefined ? Number(assignmentId) : agentId;
    try {
      await api.patch(`/api/v1/agent/tickets/${id}`, {
        assigned_agent_id: targetAgentId,
      });
      setSuccess(targetAgentId === null ? "Ticket unassigned." : "Ticket assignment updated.");
      await load();
    } catch (caught) {
      setActionError(getApiErrorMessage(caught, "Unable to assign ticket."));
    } finally {
      setUpdating(false);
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

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !reply.trim() || replying) return;
    setReplying(true);
    setReplyError("");
    setSuccess("");
    try {
      await api.post(`/api/v1/tickets/${id}/messages`, {
        body: reply,
        is_internal_note: mode === "internal",
      });
      setReply("");
      setSuccess(mode === "internal" ? "Internal note added." : "Reply sent.");
      await load();
    } catch (caught) {
      setReplyError(getApiErrorMessage(caught, "Unable to send message."));
    } finally {
      setReplying(false);
    }
  };

  if (loadError) {
    return (
      <div className="empty-state" role="alert">
        <h2>{loadError}</h2>
        <Link to="/agent/queue">Back to queue</Link>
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
        <Link className="button-secondary" to="/agent/queue">
          Back to queue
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
              <article
                key={message.id}
                className={`message ${message.is_internal_note ? "internal-message" : ""}`}
              >
                <strong>{message.is_internal_note ? "Staff only · Internal note" : "Conversation"}</strong>
                <p>{message.body}</p>
              </article>
            ))
          ) : (
            <div className="empty-state compact-empty">
              <p>No replies yet.</p>
            </div>
          )}
          <form className="reply-form" onSubmit={send}>
            <select
              aria-label="Message visibility"
              value={mode}
              onChange={(event) => setMode(event.target.value as "public" | "internal")}
            >
              <option value="public">Public reply</option>
              <option value="internal">Internal note</option>
            </select>
            <textarea
              rows={4}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder={mode === "public" ? "Write a customer-visible response..." : "Write a staff-only note..."}
            />
            <button className="button-primary" type="submit" disabled={replying || !reply.trim()}>
              {replying ? "Sending..." : "Send"}
            </button>
          </form>
        </section>
        <aside className="panel ticket-info">
          <h2>Ticket controls</h2>
          <ErrorBanner message={actionError} />
          <SuccessToast message={success} />
          <label>
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label>
            Priority
            <select value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
          <label>
            Status change note
            <input
              value={statusNote}
              maxLength={300}
              onChange={(event) => setStatusNote(event.target.value)}
              placeholder="Optional note for status timeline..."
            />
          </label>
          <button className="button-primary" type="button" onClick={update} disabled={updating}>
            {updating ? "Updating..." : "Update ticket"}
          </button>
          <h3>Assignment</h3>
          <div className="row-actions">
            {user && (
              <button
                className="button-secondary"
                type="button"
                disabled={updating}
                onClick={() => void assignTicket(user.id)}
              >
                Assign to me
              </button>
            )}
            <button
              className="button-secondary"
              type="button"
              disabled={updating || ticket.assigned_agent_id === null}
              onClick={() => void assignTicket(null)}
            >
              Unassign
            </button>
          </div>
          <label>
            Agent or admin
            <select value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)}>
              <option value="">Select active staff</option>
              {activeAgents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.full_name} ({agent.role})
                </option>
              ))}
            </select>
          </label>
          <button
            className="button-primary"
            type="button"
            onClick={() => void assignTicket()}
            disabled={!assignmentId || updating}
          >
            Reassign
          </button>
          <p className="assigned-agent-label">Assigned: {ticket.assigned_agent_name || "Unassigned"}</p>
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
