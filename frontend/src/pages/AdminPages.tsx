import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { CmsArticle, User } from "../types";
import { Pagination } from "../components/Pagination";
import { ConfirmDialog, ErrorBanner, SuccessToast } from "../components/Feedback";

export function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [agentTotal, setAgentTotal] = useState(0);
  const [articleTotal, setArticleTotal] = useState(0);
  const [publishedTotal, setPublishedTotal] = useState(0);
  useEffect(() => {
    api.get<{
      users: number;
      agents: number;
      tickets: number;
      categories: number;
      articles: number;
      published_articles: number;
    }>("/api/v1/admin/dashboard").then((response) => {
      setUserTotal(response.data.users);
      setAgentTotal(response.data.agents);
      setArticleTotal(response.data.articles);
      setPublishedTotal(response.data.published_articles);
    }).catch(() => {});
    api.get<{ items: CmsArticle[] }>("/api/v1/admin/cms/articles", { params: { limit: 6 } })
      .then((response) => setArticles(response.data.items))
      .catch(() => setArticles([]));
  }, []);
  return (
    <div>
      <div className="page-header"><div><p className="eyebrow">Admin console</p><h1>Operations overview</h1><p>Monitor users and knowledge content.</p></div></div>
      <div className="stat-grid"><article className="stat-card"><span>Users</span><strong>{userTotal}</strong></article><article className="stat-card"><span>Agents</span><strong>{agentTotal}</strong></article><article className="stat-card"><span>Articles</span><strong>{articleTotal}</strong></article><article className="stat-card"><span>Published</span><strong>{publishedTotal}</strong></article></div>
      <section className="panel"><h2>Recent articles</h2><div className="article-list">{articles.slice(0, 6).map((article) => <div className="article-card" key={article.id}><div><strong>{article.title}</strong><p>{article.category}</p></div><span>{article.is_published ? "Published" : "Draft"}</span></div>)}</div></section>
    </div>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = () => api.get<{ items: User[]; pagination: { total_pages: number } }>("/api/v1/admin/users", { params: { q: query || undefined, page, limit: 20 } }).then((response) => {
    setUsers(response.data.items);
    setTotalPages(response.data.pagination.total_pages);
  }).catch(() => setError("Unable to load users."));
  useEffect(() => { void load(); }, [query, page]);
  const updateRole = async (id: number, role: "customer" | "agent" | "admin") => {
    setError("");
    try { await api.patch(`/api/v1/admin/users/${id}/role`, { role }); setSuccess("User role updated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update user role."); }
  };
  const updateStatus = async (id: number, isActive: boolean) => {
    setError("");
    try { await api.patch(`/api/v1/admin/users/${id}/status`, { is_active: isActive }); setSuccess("User status updated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update user status."); }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">Administration</p><h1>User management</h1><p>Manage portal access and roles.</p></div></div><ErrorBanner message={error}/><SuccessToast message={success}/><div className="toolbar"><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search name or email..." /></div>
      <section className="panel">
        <div className="ticket-table">
          <div className="ticket-table-head"><span>User</span><span>Email</span><span>Role</span><span>Status</span></div>
          {users.map((user) => (
            <div className="ticket-table-row" key={user.id}>
              <strong>{user.full_name}</strong><span>{user.email}</span>
              <select value={user.role} onChange={(event) => void updateRole(user.id, event.target.value as "customer" | "agent" | "admin")}><option value="customer">Customer</option><option value="agent">Agent</option><option value="admin">Admin</option></select>
              <button className={`status-badge ${user.is_active ? "status-resolved" : "status-closed"}`} onClick={() => void updateStatus(user.id, !user.is_active)}>{user.is_active ? "Active" : "Inactive"}</button>
            </div>
          ))}
        </div>
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage}/>
      </section>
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
  const load = () => api.get<Category[]>("/api/v1/admin/categories").then((response) => setCategories(response.data));
  useEffect(() => { void load(); }, []);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try { await api.post("/api/v1/admin/categories", { name, description }); setName(""); setDescription(""); setSuccess("Category created."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to create category."); }
  };
  const toggle = async (category: Category) => {
    setError("");
    try { await api.patch(`/api/v1/admin/categories/${category.id}`, { is_active: !category.is_active }); setSuccess(category.is_active ? "Category deactivated." : "Category activated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update category."); }
  };
  const saveEdit = async () => {
    if (!editing) return;
    setError("");
    try { await api.patch(`/api/v1/admin/categories/${editing.id}`, { name: editName, description: editDescription }); setEditing(null); setSuccess("Category updated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update category."); }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">Administration</p><h1>Ticket categories</h1><p>Organize incoming support requests.</p></div></div>
      <ErrorBanner message={error}/><SuccessToast message={success}/>
      <form className="form-panel compact-form" onSubmit={create}><label htmlFor="category-name">Category name</label><input id="category-name" value={name} onChange={(event) => setName(event.target.value)} required /><label htmlFor="category-description">Description</label><input id="category-description" value={description} onChange={(event) => setDescription(event.target.value)} /><button className="button-primary">Add category</button></form>
      <section className="panel"><div className="ticket-table"><div className="ticket-table-head"><span>Category</span><span>Description</span><span>Status</span></div>{categories.map((category) => <div className="ticket-table-row" key={category.id}>
        {editing?.id === category.id ? (
          <>
            <input value={editName} onChange={(event) => setEditName(event.target.value)} aria-label="Category name"/>
            <input value={editDescription} onChange={(event) => setEditDescription(event.target.value)} aria-label="Category description"/>
            <span className="row-actions"><button className="button-primary compact" onClick={() => void saveEdit()}>Save</button><button className="button-secondary compact" onClick={() => setEditing(null)}>Cancel</button></span>
          </>
        ) : (
          <>
            <strong>{category.name}</strong><span>{category.description || "No description"}</span>
            <span className="row-actions">
              <button className="button-secondary compact" onClick={() => { setEditing(category); setEditName(category.name); setEditDescription(category.description || ""); }}>Edit</button>
              <button className={`status-badge ${category.is_active ? "status-resolved" : "status-closed"}`} onClick={() => category.is_active ? setPendingDeactivate(category) : void toggle(category)}>{category.is_active ? "Active" : "Inactive"}</button>
            </span>
          </>
        )}
      </div>)}</div></section>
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
  const [editing, setEditing] = useState<CmsArticle | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editBody, setEditBody] = useState("");
  const [pendingDelete, setPendingDelete] = useState<CmsArticle | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = () => api.get<{ items: CmsArticle[]; pagination: { total_pages: number } }>("/api/v1/admin/cms/articles", { params: { page, limit: 20 } }).then((response) => { setArticles(response.data.items); setTotalPages(response.data.pagination.total_pages); });
  useEffect(() => { void load(); }, [page]);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try { await api.post("/api/v1/admin/cms/articles", { title, slug, category, body_markdown: body, is_published: false }); setTitle(""); setSlug(""); setBody(""); setCategory(""); setSuccess("Draft article created."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to create article."); }
  };
  const toggle = async (article: CmsArticle) => {
    setError("");
    try { await api.put(`/api/v1/admin/cms/articles/${article.id}`, { title: article.title, slug: article.slug, category: article.category, summary: article.summary, meta_description: article.meta_description, body_markdown: article.body_markdown, is_published: !article.is_published }); setSuccess(article.is_published ? "Article unpublished." : "Article published."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update article."); }
  };
  const saveEdit = async () => {
    if (!editing) return;
    setError("");
    try { await api.put(`/api/v1/admin/cms/articles/${editing.id}`, { title: editTitle, slug: editSlug, category: editCategory, summary: editing.summary, meta_description: editing.meta_description, body_markdown: editBody, is_published: editing.is_published }); setEditing(null); setSuccess("Article updated."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to update article."); }
  };
  const remove = async (article: CmsArticle) => {
    setError("");
    try { await api.delete(`/api/v1/admin/cms/articles/${article.id}`); setPendingDelete(null); setSuccess("Article deleted."); await load(); }
    catch (caught) { setError((caught as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || "Unable to delete article."); }
  };
  return (
    <div><div className="page-header"><div><p className="eyebrow">Content management</p><h1>Knowledge Base articles</h1></div></div>
      <ErrorBanner message={error}/><SuccessToast message={success}/>
      <form className="form-panel compact-form" onSubmit={create}><div className="form-grid"><div><label htmlFor="cms-title">Title</label><input id="cms-title" value={title} onChange={(event) => setTitle(event.target.value)} required /></div><div><label htmlFor="cms-slug">Slug</label><input id="cms-slug" value={slug} onChange={(event) => setSlug(event.target.value)} required /></div></div><label htmlFor="cms-category">Category</label><input id="cms-category" value={category} onChange={(event) => setCategory(event.target.value)} required /><label htmlFor="cms-body">Article content</label><textarea id="cms-body" rows={5} value={body} onChange={(event) => setBody(event.target.value)} required /><button className="button-primary">Save draft</button></form>
      {editing && (
        <form className="form-panel compact-form" onSubmit={(event) => { event.preventDefault(); void saveEdit(); }}>
          <h2>Edit article content</h2>
          <label>Article content<textarea rows={8} value={editBody} onChange={(event) => setEditBody(event.target.value)} required /></label>
          <button className="button-primary">Save article</button>
        </form>
      )}
      <section className="panel"><div className="ticket-table"><div className="ticket-table-head"><span>Title</span><span>Category</span><span>Status</span><span>Actions</span></div>{articles.map((article) => (
        <div className="ticket-table-row" key={article.id}>
          {editing?.id === article.id ? (
            <>
              <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} aria-label="Article title"/>
              <input value={editCategory} onChange={(event) => setEditCategory(event.target.value)} aria-label="Article category"/>
              <span><input value={editSlug} onChange={(event) => setEditSlug(event.target.value)} aria-label="Article slug"/></span>
              <span className="row-actions"><button className="button-primary compact" onClick={() => void saveEdit()}>Save</button><button className="button-secondary compact" onClick={() => setEditing(null)}>Cancel</button></span>
            </>
          ) : (
            <>
              <strong>{article.title}</strong><span>{article.category}</span><span className={`status-badge ${article.is_published ? "status-resolved" : "status-closed"}`}>{article.is_published ? "Published" : "Draft"}</span>
              <span className="row-actions">
                <button className="button-secondary compact" onClick={() => { setEditing(article); setEditTitle(article.title); setEditSlug(article.slug); setEditCategory(article.category); setEditBody(article.body_markdown); }}>Edit</button>
                <button className="button-secondary compact" onClick={() => void toggle(article)}>{article.is_published ? "Unpublish" : "Publish"}</button>
                <button className="button-danger compact" onClick={() => setPendingDelete(article)}>Delete</button>
              </span>
            </>
          )}
        </div>
      ))}</div><Pagination page={page} totalPages={totalPages} onPageChange={setPage}/></section>
      <ConfirmDialog open={pendingDelete !== null} title="Delete article?" message="This published or draft article will be permanently deleted." confirmLabel="Delete" onCancel={() => setPendingDelete(null)} onConfirm={() => { if (pendingDelete) void remove(pendingDelete); }}/>
    </div>
  );
}
