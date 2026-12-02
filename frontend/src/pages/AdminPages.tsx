import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { CmsArticle, Role, User } from "../types";
import { Pagination } from "../components/Pagination";
import { ConfirmDialog, ErrorBanner, SuccessToast } from "../components/Feedback";

export function AdminDashboard() {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [agentTotal, setAgentTotal] = useState(0);
  const [publishedTotal, setPublishedTotal] = useState(0);
  const [categoryTotal, setCategoryTotal] = useState(0);
  const [customerTotal, setCustomerTotal] = useState(0);
  const [ticketTotal, setTicketTotal] = useState(0);
  const [openTicketTotal, setOpenTicketTotal] = useState(0);
  const [inProgressTicketTotal, setInProgressTicketTotal] = useState(0);
  const [resolvedTicketTotal, setResolvedTicketTotal] = useState(0);
  const [recentTickets, setRecentTickets] = useState<Array<{ id: number; ticket_code: string; subject: string; status: string; priority: string; updated_at: string }>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    api.get<{
      users: number;
      customers: number;
      agents: number;
      tickets: number;
      categories: number;
      articles: number;
      published_articles: number;
      open_tickets: number;
      in_progress_tickets: number;
      resolved_tickets: number;
      recent_tickets: Array<{ id: number; ticket_code: string; subject: string; status: string; priority: string; updated_at: string }>;
    }>("/api/v1/admin/dashboard").then((response) => {
      setUserTotal(response.data.users);
      setCustomerTotal(response.data.customers);
      setAgentTotal(response.data.agents);
      setTicketTotal(response.data.tickets);
      setOpenTicketTotal(response.data.open_tickets);
      setInProgressTicketTotal(response.data.in_progress_tickets);
      setResolvedTicketTotal(response.data.resolved_tickets);
      setRecentTickets(response.data.recent_tickets);
      setPublishedTotal(response.data.published_articles);
      setCategoryTotal(response.data.categories);
    }).catch(() => setError("Unable to load dashboard metrics."));
    api.get<{ items: CmsArticle[] }>("/api/v1/admin/cms/articles", { params: { limit: 6 } })
      .then((response) => setArticles(response.data.items))
      .catch(() => setArticles([]));
  }, []);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Admin console</p><h1>Operations overview</h1><p>Monitor users and knowledge content.</p></div></div>
      <ErrorBanner message={error}/>
      <div className="stat-grid"><article className="stat-card"><span>Users</span><strong>{userTotal}</strong></article><article className="stat-card"><span>Customers</span><strong>{customerTotal}</strong></article><article className="stat-card"><span>Agents</span><strong>{agentTotal}</strong></article><article className="stat-card"><span>Categories</span><strong>{categoryTotal}</strong></article><article className="stat-card"><span>Total tickets</span><strong>{ticketTotal}</strong></article><article className="stat-card"><span>Open tickets</span><strong>{openTicketTotal}</strong></article><article className="stat-card"><span>In progress</span><strong>{inProgressTicketTotal}</strong></article><article className="stat-card"><span>Resolved tickets</span><strong>{resolvedTicketTotal}</strong></article><article className="stat-card"><span>Published articles</span><strong>{publishedTotal}</strong></article></div>
      <section className="panel"><h2>Recent ticket activity</h2>{recentTickets.length ? <div className="ticket-list">{recentTickets.map((ticket) => <div className="ticket-row" key={ticket.id}><strong>{ticket.ticket_code}</strong><span>{ticket.subject}</span><span className={`status-badge status-${ticket.status}`}>{ticket.status.replace("_", " ")}</span></div>)}</div> : <div className="empty-state"><p>No ticket activity yet.</p></div>}</section>
      <section className="panel"><h2>Recent articles</h2>{articles.length ? <div className="article-list">{articles.slice(0, 6).map((article) => <div className="article-card" key={article.id}><div><strong>{article.title}</strong><p>{article.category}</p></div><span>{article.is_published ? "Published" : "Draft"}</span></div>)}</div> : <div className="empty-state"><p>No articles yet.</p></div>}</section>
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingRoleChange, setPendingRoleChange] = useState<{ user: User; nextRole: Role } | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{ user: User; nextActive: boolean } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<{ items: User[]; pagination: { total_pages: number } }>("/api/v1/admin/users", {
        params: {
          q: query.trim() || undefined,
          role: roleFilter || undefined,
          is_active: statusFilter === "" ? undefined : statusFilter === "active",
          page,
          limit: 20,
        },
      });
      setUsers(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    } catch {
      setError("Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, [query, roleFilter, statusFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateRole = async (id: number, role: Role) => {
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.patch(`/api/v1/admin/users/${id}/role`, { role });
      setSuccess("User role updated.");
      await load();
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update user role.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: number, isActive: boolean) => {
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.patch(`/api/v1/admin/users/${id}/status`, { is_active: isActive });
      setSuccess("User status updated.");
      await load();
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update user status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Administration</p><h1>User management</h1><p>Manage portal access and roles.</p></div></div>
      <ErrorBanner message={error}/>
      <SuccessToast message={success}/>
      <div className="toolbar">
        <input
          value={query}
          onChange={(event) => { setQuery(event.target.value); setPage(1); }}
          placeholder="Search name or email..."
        />
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}
        >
          <option value="">All roles</option>
          <option value="customer">Customer</option>
          <option value="agent">Agent</option>
          <option value="admin">Admin</option>
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      <section className="panel">
        {loading ? (
          <div className="loading-card" role="status">Loading users...</div>
        ) : users.length ? (
          <>
            <div className="ticket-table">
              <div className="ticket-table-head"><span>User</span><span>Email</span><span>Role</span><span>Status</span></div>
              {users.map((user) => (
                <div className="ticket-table-row" key={user.id}>
                  <strong>{user.full_name}</strong><span>{user.email}</span>
                  <select
                    aria-label={`Role for ${user.email}`}
                    value={user.role}
                    disabled={saving}
                    onChange={(event) => {
                      const nextRole = event.target.value as Role;
                      if (nextRole !== user.role) setPendingRoleChange({ user, nextRole });
                    }}
                  >
                    <option value="customer">Customer</option>
                    <option value="agent">Agent</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    disabled={saving}
                    className={`status-badge ${user.is_active ? "status-resolved" : "status-closed"}`}
                    onClick={() => setPendingStatusChange({ user, nextActive: !user.is_active })}
                  >
                    {user.is_active ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage}/>
          </>
        ) : (
          <div className="empty-state">
            <h3>No matching users</h3>
            <p>Adjust your search or filters.</p>
          </div>
        )}
      </section>
      <ConfirmDialog
        open={pendingRoleChange !== null}
        title="Change user role?"
        message={
          pendingRoleChange
            ? `Change ${pendingRoleChange.user.email} from ${pendingRoleChange.user.role} to ${pendingRoleChange.nextRole}?`
            : ""
        }
        confirmLabel={saving ? "Updating..." : "Confirm role"}
        onCancel={() => setPendingRoleChange(null)}
        onConfirm={() => {
          if (pendingRoleChange && !saving) {
            const { user, nextRole } = pendingRoleChange;
            setPendingRoleChange(null);
            void updateRole(user.id, nextRole);
          }
        }}
      />
      <ConfirmDialog
        open={pendingStatusChange !== null}
        title={pendingStatusChange?.nextActive ? "Activate user?" : "Deactivate user?"}
        message={
          pendingStatusChange
            ? pendingStatusChange.nextActive
              ? `Allow ${pendingStatusChange.user.email} to sign in again?`
              : `Block ${pendingStatusChange.user.email} from signing in or using existing tokens?`
            : ""
        }
        confirmLabel={pendingStatusChange?.nextActive ? "Activate" : "Deactivate"}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={() => {
          if (pendingStatusChange && !saving) {
            const { user, nextActive } = pendingStatusChange;
            setPendingStatusChange(null);
            void updateStatus(user.id, nextActive);
          }
        }}
      />
    </div>
  );
}

interface Category { id: number; name: string; slug: string; description: string | null; is_active: boolean }

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [pendingDeactivate, setPendingDeactivate] = useState<Category | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<Category[]>("/api/v1/admin/categories");
      setCategories(response.data);
    } catch {
      setError("Unable to load ticket categories.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || !name.trim()) return;
    setError("");
    setSuccess("");
    setSaving(true);
    try { 
      await api.post("/api/v1/admin/categories", {name, description, });
    setName("");
    setDescription("");
    setSuccess("Category created.");
     await load();
    }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to create category."); }
    finally { setSaving(false); }
  };
  const toggle = async (category: Category) => {
    if (saving) return;
    setError("");
    setSuccess("");
    setSaving(true);
    try { await api.patch(`/api/v1/admin/categories/${category.id}`, { is_active: !category.is_active }); setSuccess(category.is_active ? "Category deactivated." : "Category activated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update category."); }
    finally { setSaving(false); }
  };
  const saveEdit = async () => {
    if (!editing || saving || !editName.trim()) return;
    setError("");
    setSuccess("");
    setSaving(true);
    try { await api.patch(`/api/v1/admin/categories/${editing.id}`, { name: editName, description: editDescription }); setEditing(null); setSuccess("Category updated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update category."); }
    finally { setSaving(false); }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">Administration</p><h1>Ticket categories</h1><p>Organize incoming support requests.</p></div></div>
      <ErrorBanner message={error}/>{error === "Unable to load ticket categories." && <button className="button-secondary compact" type="button" onClick={() => void load()}>Retry loading categories</button>}<SuccessToast message={success}/>
      <form className="form-panel compact-form" onSubmit={create}><label htmlFor="category-name">Category name</label><input id="category-name" value={name} onChange={(event) => setName(event.target.value)} required /><label htmlFor="category-description">Description</label><input id="category-description" value={description} onChange={(event) => setDescription(event.target.value)} /><button className="button-primary" disabled={saving || !name.trim()}>{saving ? "Saving..." : "Add category"}</button></form>
      <section className="panel">{loading ? <div className="loading-card" role="status">Loading ticket categories...</div> : !categories.length ? <div className="empty-state"><h2>No ticket categories yet</h2><p>Create a category above to make it available for new tickets.</p></div> : <div className="ticket-table"><div className="ticket-table-head"><span>Category</span><span>Description</span><span>Status</span></div>{categories.map((category) => <div className="ticket-table-row" key={category.id}>
        {editing?.id === category.id ? (
          <>
            <input value={editName} onChange={(event) => setEditName(event.target.value)} aria-label="Category name"/>
            <input value={editDescription} onChange={(event) => setEditDescription(event.target.value)} aria-label="Category description"/>
            <span className="row-actions"><button className="button-primary compact" disabled={saving || !editName.trim()} onClick={() => void saveEdit()}>{saving ? "Saving..." : "Save"}</button><button className="button-secondary compact" disabled={saving} onClick={() => setEditing(null)}>Cancel</button></span>
          </>
        ) : (
          <>
            <strong>{category.name}</strong><span>{category.description || "No description"}</span>
            <span className="row-actions">
              <button className="button-secondary compact" disabled={saving} onClick={() => { setEditing(category); setEditName(category.name); setEditDescription(category.description || ""); }}>Edit</button>
              <button className={`status-badge ${category.is_active ? "status-resolved" : "status-closed"}`} disabled={saving} onClick={() => category.is_active ? setPendingDeactivate(category) : void toggle(category)}>{category.is_active ? "Active" : "Inactive"}</button>
            </span>
          </>
        )}
      </div>)}</div>}</section>
      <ConfirmDialog open={pendingDeactivate !== null} title="Deactivate category?" message="Existing tickets will remain linked, but this category cannot be selected for new tickets." confirmLabel="Deactivate" onCancel={() => setPendingDeactivate(null)} onConfirm={() => { if (pendingDeactivate) void toggle(pendingDeactivate); setPendingDeactivate(null); }}/>
    </div>
  );
}

export function AdminCmsPage() {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [publishOnCreate, setPublishOnCreate] = useState(false);
  const [editing, setEditing] = useState<CmsArticle | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editMetaDescription, setEditMetaDescription] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editIsPublished, setEditIsPublished] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CmsArticle | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [publicationFilter, setPublicationFilter] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<{ items: CmsArticle[]; pagination: { total_pages: number } }>("/api/v1/admin/cms/articles", {
        params: {
          q: query.trim() || undefined,
          category: categoryFilter.trim() || undefined,
          is_published: publicationFilter === "" ? undefined : publicationFilter === "published",
          page,
          limit: 20,
        },
      });
      setArticles(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    } catch (caught) {
      setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to load Knowledge Base articles.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [page, query, categoryFilter, publicationFilter]);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.post("/api/v1/admin/cms/articles", {
        title,
        slug,
        category,
        summary: summary.trim() || null,
        meta_description: metaDescription.trim() || null,
        body_markdown: body,
        is_published: publishOnCreate,
      });
      setTitle("");
      setSlug("");
      setBody("");
      setCategory("");
      setSummary("");
      setMetaDescription("");
      setPublishOnCreate(false);
      setPage(1);
      setSuccess(publishOnCreate ? "Article created and published." : "Draft article created.");
      await load();
    }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to create article."); }
    finally { setSaving(false); }
  };
  const toggle = async (article: CmsArticle) => {
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/cms/articles/${article.id}`, {
        title: article.title,
        slug: article.slug,
        category: article.category,
        summary: article.summary,
        meta_description: article.meta_description,
        body_markdown: article.body_markdown,
        is_published: !article.is_published,
      });
      setSuccess(article.is_published ? "Article unpublished." : "Article published.");
      await load();
    }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update article."); }
    finally { setSaving(false); }
  };
  const startEditing = (article: CmsArticle) => {
    setEditing(article);
    setEditTitle(article.title);
    setEditSlug(article.slug);
    setEditCategory(article.category);
    setEditSummary(article.summary || "");
    setEditMetaDescription(article.meta_description || "");
    setEditBody(article.body_markdown);
    setEditIsPublished(article.is_published);
    setError("");
    setSuccess("");
  };
  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/cms/articles/${editing.id}`, {
        title: editTitle,
        slug: editSlug,
        category: editCategory,
        summary: editSummary.trim() || null,
        meta_description: editMetaDescription.trim() || null,
        body_markdown: editBody,
        is_published: editIsPublished,
      });
      setEditing(null);
      setSuccess("Article updated.");
      await load();
    }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update article."); }
    finally { setSaving(false); }
  };
  const remove = async (article: CmsArticle) => {
    setError("");
    setSuccess("");
    setDeleting(true);
    try { await api.delete(`/api/v1/admin/cms/articles/${article.id}`); setPendingDelete(null); setSuccess("Article deleted."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to delete article."); }
    finally { setDeleting(false); }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">Content management</p><h1>Knowledge Base articles</h1></div></div>
      <ErrorBanner message={error}/><SuccessToast message={success}/>
      <form className="form-panel compact-form" onSubmit={create}>
        <h2>Create article</h2>
        <div className="form-grid">
          <label htmlFor="cms-title">Title<input id="cms-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label>
          <label htmlFor="cms-slug">Slug<input id="cms-slug" value={slug} onChange={(event) => setSlug(event.target.value)} maxLength={220} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /><small>Lowercase letters, numbers, and hyphens.</small></label>
        </div>
        <label htmlFor="cms-category">Knowledge Base category<input id="cms-category" value={category} onChange={(event) => setCategory(event.target.value)} maxLength={80} list="kb-category-suggestions" required /></label>
        <label htmlFor="cms-summary">Summary<input id="cms-summary" value={summary} onChange={(event) => setSummary(event.target.value)} /></label>
        <label htmlFor="cms-meta-description">Meta description<input id="cms-meta-description" value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={300} /></label>
        <label htmlFor="cms-body">Article content (Markdown)<textarea id="cms-body" rows={8} value={body} onChange={(event) => setBody(event.target.value)} required /></label>
        <label htmlFor="cms-publication">Visibility
          <select id="cms-publication" value={publishOnCreate ? "published" : "draft"} onChange={(event) => setPublishOnCreate(event.target.value === "published")}>
            <option value="draft">Draft (not public)</option>
            <option value="published">Published</option>
          </select>
        </label>
        <datalist id="kb-category-suggestions">
          {["Account & Login", "Ticket Management", "Technical Support", "Billing & Payments", "Attachments", "Notifications", "General Support"]
            .map((option) => <option key={option} value={option} />)}
        </datalist>
        <button className="button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : publishOnCreate ? "Create and publish" : "Save draft"}</button>
      </form>
      {editing && (
        <form className="form-panel compact-form" onSubmit={(event) => void saveEdit(event)}>
          <div className="panel-header"><h2>Edit article</h2><button className="button-secondary compact" type="button" onClick={() => setEditing(null)}>Cancel edit</button></div>
          <div className="form-grid">
            <label htmlFor="cms-edit-title">Title<input id="cms-edit-title" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={200} required /></label>
            <label htmlFor="cms-edit-slug">Slug<input id="cms-edit-slug" value={editSlug} onChange={(event) => setEditSlug(event.target.value)} maxLength={220} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></label>
          </div>
          <label htmlFor="cms-edit-category">Knowledge Base category<input id="cms-edit-category" value={editCategory} onChange={(event) => setEditCategory(event.target.value)} maxLength={80} list="kb-category-suggestions" required /></label>
          <label htmlFor="cms-edit-summary">Summary<input id="cms-edit-summary" value={editSummary} onChange={(event) => setEditSummary(event.target.value)} /></label>
          <label htmlFor="cms-edit-meta-description">Meta description<input id="cms-edit-meta-description" value={editMetaDescription} onChange={(event) => setEditMetaDescription(event.target.value)} maxLength={300} /></label>
          <label htmlFor="cms-edit-body">Article content (Markdown)<textarea id="cms-edit-body" rows={10} value={editBody} onChange={(event) => setEditBody(event.target.value)} required /></label>
          <label htmlFor="cms-edit-publication">Visibility
            <select id="cms-edit-publication" value={editIsPublished ? "published" : "draft"} onChange={(event) => setEditIsPublished(event.target.value === "published")}>
              <option value="draft">Draft (not public)</option>
              <option value="published">Published</option>
            </select>
          </label>
          <p className="muted">Last updated: {new Date(editing.updated_at).toLocaleString()}</p>
          <button className="button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save article"}</button>
        </form>
      )}
      <section className="panel">
        <h2>Manage articles</h2>
        <div className="toolbar cms-filters">
          <label htmlFor="cms-search">Search<input id="cms-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Title, slug, or content" /></label>
          <label htmlFor="cms-category-filter">Category<input id="cms-category-filter" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} placeholder="Filter by category" /></label>
          <label htmlFor="cms-status-filter">Publication status
            <select id="cms-status-filter" value={publicationFilter} onChange={(event) => { setPublicationFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>
        {loading ? <div className="loading-card" role="status">Loading articles...</div> : articles.length ? <div className="ticket-table"><div className="ticket-table-head"><span>Title</span><span>Category</span><span>Status</span><span>Actions</span></div>{articles.map((article) => (
        <div className="ticket-table-row" key={article.id}>
          <div><strong>{article.title}</strong><small className="cms-updated">Updated {new Date(article.updated_at).toLocaleDateString()}</small></div>
          <span>{article.category}</span>
          <span className={`status-badge ${article.is_published ? "status-resolved" : "status-closed"}`}>{article.is_published ? "Published" : "Draft"}</span>
          <span className="row-actions">
            <button className="button-secondary compact" type="button" onClick={() => startEditing(article)}>Edit</button>
            <button className="button-secondary compact" type="button" disabled={saving} onClick={() => void toggle(article)}>{article.is_published ? "Unpublish" : "Publish"}</button>
            <button className="button-danger compact" type="button" onClick={() => setPendingDelete(article)}>Delete</button>
          </span>
        </div>
      ))}</div> : <div className="empty-state"><h3>No matching articles</h3><p>Adjust your search or filters, or create a new article.</p></div>}
        {!loading && <Pagination page={page} totalPages={totalPages} onPageChange={setPage}/>}
      </section>
      <ConfirmDialog open={pendingDelete !== null} title="Delete article?" message="This published or draft article will be permanently deleted." confirmLabel={deleting ? "Deleting..." : "Delete"} onCancel={() => setPendingDelete(null)} onConfirm={() => { if (pendingDelete && !deleting) void remove(pendingDelete); }}/>
    </div>
  );
}
