import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, LifeBuoy, Search } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { Pagination } from "../components/Pagination";
import { api } from "../api/client";
import type { CmsArticle } from "../types";
import { useAuth } from "../context/AuthContext";
import { getRoleHome } from "../lib/navigation";

type ArticlePage = {
  items: CmsArticle[];
  pagination: { total_pages: number };
};

const curatedPopularSlugs = [
  "how-to-reset-your-password",
  "how-to-login-to-assistflow",
  "how-to-create-a-support-ticket",
  "how-to-track-your-ticket",
  "how-to-upload-ticket-attachments",
  "how-to-check-notifications",
  "submit-an-effective-support-ticket",
];

function ArticleCard({ article }: { article: CmsArticle }) {
  return (
    <Link to={`/kb/${encodeURIComponent(article.slug)}`} className="article-card">
      <div>
        <strong>{article.title}</strong>
        <p>{article.summary || article.category}</p>
        <small>Updated {new Date(article.updated_at).toLocaleDateString()}</small>
      </div>
      <span>Read article <ArrowRight size={16} aria-hidden="true" /></span>
    </Link>
  );
}

export function KnowledgeBasePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [directory, setDirectory] = useState<CmsArticle[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [loading, setLoading] = useState(true);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [directoryError, setDirectoryError] = useState("");
  const [categoriesError, setCategoriesError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api.get<ArticlePage>("/api/v1/kb/articles", {
      params: {
        q: debouncedQuery || undefined,
        category: selectedCategory || undefined,
        page,
        limit: 20,
      },
      signal: controller.signal,
    }).then((response) => {
      setArticles(response.data.items);
      setTotalPages(response.data.pagination.total_pages);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Unable to load Knowledge Base articles. Please try again.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [debouncedQuery, selectedCategory, page, reloadKey]);

  useEffect(() => {
    let active = true;
    setDirectoryLoading(true);
    setDirectoryError("");
    api.get<ArticlePage>("/api/v1/kb/articles", { params: { page: 1, limit: 100 } })
      .then((response) => {
        if (active) setDirectory(response.data.items);
      })
      .catch(() => {
        if (active) setDirectoryError("Article discovery sections could not be loaded.");
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setCategoriesLoading(true);
    setCategoriesError("");
    api.get<string[]>("/api/v1/kb/categories")
      .then((response) => {
        if (active) setCategories(response.data);
      })
      .catch(() => {
        if (active) setCategoriesError("Article categories could not be loaded.");
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery) next.set("q", debouncedQuery);
    if (selectedCategory) next.set("category", selectedCategory);
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, selectedCategory, setSearchParams]);

  const popularArticles = useMemo(() => {
    const bySlug = new Map(directory.map((article) => [article.slug, article]));
    return curatedPopularSlugs.flatMap((slug) => {
      const article = bySlug.get(slug);
      return article ? [article] : [];
    }).slice(0, 4);
  }, [directory]);
  const showDiscovery = !debouncedQuery && !selectedCategory;

  return (
    <main className="public-page">
      <header className="public-header">
        <Link className="brand" to="/"><LifeBuoy size={22} /> AssistFlow</Link>
        {user ? (
          <div>
            <Link to={getRoleHome(user.role)} className="text-link">Workspace</Link>
            <button className="button-secondary compact" type="button" onClick={() => { logout(); navigate("/login", { replace: true }); }}>Sign out</button>
          </div>
        ) : (
          <div><Link to="/login" className="text-link">Sign in</Link><Link to="/register" className="button-primary compact">Create account</Link></div>
        )}
      </header>
      <section className="kb-hero">
        <h1>How can we help you today?</h1>
        <p>Search guides, FAQs, and troubleshooting articles</p>
        <label className="kb-search">
          <Search size={19} aria-hidden="true" />
          <span className="visually-hidden">Search articles</span>
          <input
            type="search"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            placeholder="Search by topic or question..."
          />
        </label>
      </section>
      <section className="kb-content">
        <section className="kb-categories" aria-labelledby="kb-category-heading">
          <h2 id="kb-category-heading">Browse by category</h2>
          {categoriesLoading ? <p className="muted" role="status">Loading categories...</p> : categoriesError ? (
            <p className="kb-inline-error" role="alert">{categoriesError}</p>
          ) : categories.length ? (
            <div className="kb-category-list">
              <button
                type="button"
                className={`kb-category-chip ${selectedCategory ? "" : "active"}`}
                aria-pressed={!selectedCategory}
                onClick={() => { setSelectedCategory(""); setPage(1); }}
              >
                All topics
              </button>
              {categories.map((category) => (
                <button
                  type="button"
                  className={`kb-category-chip ${selectedCategory === category ? "active" : ""}`}
                  aria-pressed={selectedCategory === category}
                  key={category}
                  onClick={() => { setSelectedCategory(category); setPage(1); }}
                >
                  {category}
                </button>
              ))}
            </div>
          ) : <p className="muted">No article categories are available yet.</p>}
        </section>
        {directoryError && <p className="kb-inline-error" role="status">{directoryError}</p>}

        {showDiscovery && (
          <>
            <section className="kb-discovery-section">
              <h2>Popular articles</h2>
              {directoryLoading ? <div className="loading-card" role="status">Loading popular guides...</div> : popularArticles.length ? (
                <div className="article-list">
                  {popularArticles.map((article) => <ArticleCard key={article.id} article={article} />)}
                </div>
              ) : <p className="muted">No featured guides are available yet.</p>}
            </section>
            <section className="kb-discovery-section">
              <h2>Recently updated</h2>
              {directoryLoading ? <div className="loading-card" role="status">Loading recent articles...</div> : directory.length ? (
                <div className="article-list">
                  {directory.slice(0, 5).map((article) => <ArticleCard key={article.id} article={article} />)}
                </div>
              ) : <p className="muted">No published articles are available yet.</p>}
            </section>
          </>
        )}

        <section className="kb-results" aria-live="polite">
          <h2>{debouncedQuery || selectedCategory ? "Search results" : "All articles"}</h2>
          {error ? (
            <div className="empty-state" role="alert">
              <h3>Articles unavailable</h3>
              <p>{error}</p>
              <button className="button-secondary" type="button" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
            </div>
          ) : loading ? <div className="loading-card" role="status">Loading articles...</div> : articles.length ? (
            <>
              <div className="article-list">
                {articles.map((article) => <ArticleCard key={article.id} article={article} />)}
              </div>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          ) : (
            <div className="empty-state"><h3>No articles found</h3><p>Try a different search or category.</p></div>
          )}
        </section>
      </section>
    </main>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [article, setArticle] = useState<CmsArticle | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<CmsArticle[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setArticle(null);
    setError("");
    setRelatedArticles([]);
    api.get<CmsArticle>(`/api/v1/kb/articles/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (!active) return;
        setArticle(response.data);
        setRelatedLoading(true);
        api.get<ArticlePage>("/api/v1/kb/articles", {
          params: { category: response.data.category, page: 1, limit: 5 },
        }).then((relatedResponse) => {
          if (active) setRelatedArticles(relatedResponse.data.items.filter((item) => item.slug !== response.data.slug));
        }).catch(() => {
          if (active) setRelatedArticles([]);
        }).finally(() => {
          if (active) setRelatedLoading(false);
        });
      })
      .catch(() => {
        if (active) setError("This article could not be found or is no longer published.");
      });
    return () => { active = false; };
  }, [slug]);

  return (
    <main className="public-page">
      <header className="public-header">
        <Link className="brand" to="/"><LifeBuoy size={22} /> AssistFlow</Link>
        {user ? (
          <Link to={getRoleHome(user.role)} className="text-link">Workspace</Link>
        ) : (
          <Link to="/login" className="text-link">Sign in</Link>
        )}
      </header>
      {error ? (
        <div className="empty-state"><h2>{error}</h2><Link to="/kb">Back to Knowledge Base</Link></div>
      ) : !article ? (
        <div className="loading-card" role="status">Loading article...</div>
      ) : (
        <>
          <article className="article-detail">
            <Link className="back-link" to="/kb">Knowledge Base</Link>
            <p className="article-category">{article.category}</p>
            <h1>{article.title}</h1>
            {article.summary && <p className="article-summary">{article.summary}</p>}
            <p className="article-updated">Updated {new Date(article.updated_at).toLocaleDateString()}</p>
            <div className="article-body"><ReactMarkdown rehypePlugins={[rehypeSanitize]}>{article.body_markdown}</ReactMarkdown></div>
          </article>
          <section className="kb-related">
            <h2>Related articles</h2>
            {relatedLoading ? <p className="muted" role="status">Loading related articles...</p> : relatedArticles.length ? (
              <div className="article-list">
                {relatedArticles.map((related) => <ArticleCard key={related.id} article={related} />)}
              </div>
            ) : <p className="muted">No related articles in this category yet.</p>}
          </section>
        </>
      )}
    </main>
  );
}
