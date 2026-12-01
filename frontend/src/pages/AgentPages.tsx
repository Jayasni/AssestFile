import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Attachment, Ticket, TicketHistory, TicketMessage } from "../types";
import { useAuth } from "../context/AuthContext";
import { Pagination } from "../components/Pagination";
import { ErrorBanner, SuccessToast } from "../components/Feedback";

export function AgentDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [queueTotal, setQueueTotal] = useState(0);
  const [openTotal, setOpenTotal] = useState(0);
  const [resolvedTotal, setResolvedTotal] = useState(0);
  const [assignedTotal, setAssignedTotal] = useState(0);
  useEffect(() => {
    api.get<{
      total_tickets: number;
      assigned: number;
      open: number;
      resolved: number;
    }>("/api/v1/dashboard/agent").then((response) => {
      setQueueTotal(response.data.total_tickets);
      setAssignedTotal(response.data.assigned);
      setOpenTotal(response.data.open);
      setResolvedTotal(response.data.resolved);
    }).catch(() => {});
    api.get<{ items: Ticket[] }>("/api/v1/agent/tickets", { params: { limit: 8 } })
      .then((response) => setTickets(response.data.items))
      .catch(() => setTickets([]));
  }, []);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Agent workspace</p><h1>Support workload</h1><p>Your current support overview.</p></div><Link className="button-primary" to="/agent/queue">Open queue</Link></div>
      <div className="stat-grid"><article className="stat-card"><span>Queue</span><strong>{queueTotal}</strong></article><article className="stat-card"><span>Assigned</span><strong>{assignedTotal}</strong></article><article className="stat-card"><span>Open</span><strong>{openTotal}</strong></article><article className="stat-card"><span>Resolved</span><strong>{resolvedTotal}</strong></article></div>
      <section className="panel"><div className="panel-header"><h2>Priority work</h2></div><div className="ticket-list">{tickets.filter((ticket) => ticket.priority === "high" || ticket.priority === "urgent").slice(0, 8).map((ticket) => <Link className="ticket-row" key={ticket.id} to={`/agent/tickets/${ticket.id}`}><strong>{ticket.ticket_code}</strong><span>{ticket.subject}</span><span>{ticket.priority}</span></Link>)}</div></section>
    </div>
  );
}

export function AgentQueuePage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assigned, setAssigned] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const load = () => api.get<{ items: Ticket[]; pagination: { total_pages: number } }>("/api/v1/agent/tickets", {
    params: {
      q: query || undefined,
      status: status || undefined,
      priority: priority || undefined,
      assigned: assigned === "" ? undefined : assigned === "true",
      page,
      limit: 20,
    },
  }).then((response) => {
    setTickets(response.data.items);
    setTotalPages(response.data.pagination.total_pages);
  });
  useEffect(() => { void load(); }, [query, status, priority, assigned, page]);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Agent inbox</p><h1>Ticket queue</h1><p>Triage and manage support requests.</p></div></div>
      <div className="toolbar"><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search tickets..." /><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><select value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }}><option value="">All priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select><select value={assigned} onChange={(event) => { setAssigned(event.target.value); setPage(1); }}><option value="">All assignment states</option><option value="true">Assigned</option><option value="false">Unassigned</option></select></div>
      <section className="panel"><div className="ticket-table"><div className="ticket-table-head"><span>Ticket</span><span>Subject</span><span>Status</span><span>Priority / Assignee</span></div>{tickets.map((ticket) => <Link className="ticket-table-row" key={ticket.id} to={`/agent/tickets/${ticket.id}`}><strong>{ticket.ticket_code}</strong><span>{ticket.subject}</span><span className={`status-badge status-${ticket.status}`}>{ticket.status.replace("_", " ")}</span><span>{ticket.priority}<br/><small>{ticket.assigned_agent_name || "Unassigned"}</small></span></Link>)}</div><Pagination page={page} totalPages={totalPages} onPageChange={setPage}/></section>
    </div>
  );
}

export function AgentTicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<(Ticket & { messages: TicketMessage[]; history: TicketHistory[] }) | null>(null);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [mode, setMode] = useState<"public" | "internal">("public");
  const [reply, setReply] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [activeAgents, setActiveAgents] = useState<Array<{ id: number; full_name: string; role: string }>>([]);

  useEffect(() => {
    api.get<Array<{ id: number; full_name: string; role: string }>>("/api/v1/agent/agents/active")
      .then((response) => setActiveAgents(response.data))
      .catch(() => setActiveAgents([]));
  }, []);

  const load = () => {
    if (!id) return;
    Promise.all([
      api.get(`/api/v1/tickets/${id}`),
      api.get<Attachment[]>(`/api/v1/tickets/${id}/attachments`),
    ]).then(([ticketResponse, attachmentsResponse]) => {
      setTicket(ticketResponse.data);
      setStatus(ticketResponse.data.status);
      setPriority(ticketResponse.data.priority);
      setAssignmentId(ticketResponse.data.assigned_agent_id ? String(ticketResponse.data.assigned_agent_id) : "");
      setAttachments(attachmentsResponse.data);
    }).catch(() => setError("Unable to load ticket or attachments."));
  };
  useEffect(() => { void load(); }, [id]);

  const update = async () => {
    if (!id) return;
    setError("");
    try {
      await api.patch(`/api/v1/agent/tickets/${id}`, { status, priority });
      setSuccess("Ticket updated.");
      load();
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update ticket.");
    }
  };

  const assignTicket = async (agentId?: number) => {
    if (!id) return;
    setError("");
    try {
      await api.patch(`/api/v1/agent/tickets/${id}`, {
        assigned_agent_id: agentId ?? Number(assignmentId),
      });
      setSuccess("Ticket assignment updated.");
      load();
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to assign ticket.");
    }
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

  const send = async (event: FormEvent) => {
    event.preventDefault();
  };

  if (!ticket) return <div className="loading-card">Loading ticket...</div>;
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">{ticket.ticket_code}</p><h1>{ticket.subject}</h1></div><Link className="button-secondary" to="/agent/queue">Back to queue</Link></div>
      <div className="detail-grid">
        <section className="panel conversation"><h2>Conversation</h2>{ticket.messages.map((message) => <article key={message.id} className={`message ${message.is_internal_note ? "internal-message" : ""}`}><strong>{message.is_internal_note ? "Staff only · Internal note" : "Conversation"}</strong><p>{message.body}</p></article>)}
          <form className="reply-form" onSubmit={send}><select value={mode} onChange={(event) => setMode(event.target.value as "public" | "internal")}><option value="public">Public reply</option><option value="internal">Internal note</option></select><textarea rows={4} value={reply} onChange={(event) => setReply(event.target.value)} placeholder={mode === "public" ? "Write a customer-visible response..." : "Write a staff-only note..."} /><button className="button-primary" type="button" onClick={async () => { if (!id || !reply.trim()) return; await api.post(`/api/v1/tickets/${id}/messages`, { body: reply, is_internal_note: mode === "internal" }); setReply(""); load(); }}>Send</button></form>
        </section>
        <aside className="panel ticket-info">
          <h2>Ticket controls</h2>
          <ErrorBanner message={error}/>
          <SuccessToast message={success}/>
          <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="pending">Pending</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label>
          <label>Priority<select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <button className="button-primary" onClick={update}>Update ticket</button>
          <h3>Assignment</h3>
          {user && <button className="button-secondary" type="button" onClick={() => void assignTicket(user.id)}>Assign to me</button>}
          <label>Agent or admin<select value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)}><option value="">Select active staff</option>{activeAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.full_name} ({agent.role})</option>)}</select></label>
          <button className="button-primary" type="button" onClick={() => void assignTicket()} disabled={!assignmentId}>Reassign</button>
          <p className="assigned-agent-label">Assigned: {ticket.assigned_agent_name || "Unassigned"}</p>
          <h3>History</h3>{ticket.history.map((item) => <div className="timeline-item" key={item.id}>{item.old_status || "Created"} → {item.new_status}</div>)}
        </aside>
      </div>
      <section className="panel attachments-panel">
        <h2>Attachments</h2>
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
