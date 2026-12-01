import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LifeBuoy, Search } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { Pagination } from "../components/Pagination";
import { api } from "../api/client";
import type { CmsArticle } from "../types";

export function KnowledgeBasePage() {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    api.get<{ items: CmsArticle[]; pagination: { total_pages: number } }>("/api/v1/kb/articles", { params: { ...qParams(query), page, limit: 20 } })
      .then((response) => { setArticles(response.data.items); setTotalPages(response.data.pagination.total_pages); })
      .finally(() => setLoading(false));
  }, [query, page]);

  function qParams(value: string) {
    return value.trim() ? { q: value.trim() } : {};
  }

  return (
    <main className="public-page">
      <header className="public-header">
        <Link className="brand" to="/"><LifeBuoy size={22} /> AssistFlow</Link>
        <div><Link to="/login" className="text-link">Sign in</Link><Link to="/register" className="button-primary compact">Create account</Link></div>
      </header>
      <section className="kb-hero">
        <h1>How can we help you today?</h1>
        <p>Search guides, FAQs, and troubleshooting articles</p>
        <div className="kb-search"><Search size={19} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search for an answer..." /></div>
      </section>
      <section className="kb-content">
        <h2>Popular articles</h2>
        {loading ? <div className="loading-card">Loading articles...</div> : articles.length ? (
          <div className="article-list">
            {articles.map((article) => (
              <Link key={article.id} to={`/kb/${article.slug}`} className="article-card">
                <div><strong>{article.title}</strong><p>{article.summary || article.category}</p></div>
                <span>View article</span>
              </Link>
            ))}
          </div>
        ) : <div className="empty-state"><h3>No articles found</h3><p>Try another search term.</p></div>}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage}/>
      </section>
    </main>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams();
  const [article, setArticle] = useState<CmsArticle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;
    api.get<CmsArticle>(`/api/v1/kb/articles/${slug}`)
      .then((response) => setArticle(response.data))
      .catch(() => setError("This article could not be found."));
  }, [slug]);

  if (error) return <main className="public-page"><div className="empty-state"><h2>{error}</h2><Link to="/kb">Back to knowledge base</Link></div></main>;
  if (!article) return <main className="public-page"><div className="loading-card">Loading article...</div></main>;

  return (
    <main className="public-page">
      <header className="public-header">
        <Link className="brand" to="/"><LifeBuoy size={22} /> AssistFlow</Link>
        <Link to="/login" className="text-link">Sign in</Link>
      </header>
      <article className="article-detail">
        <Link className="back-link" to="/kb">Knowledge Base</Link>
        <p className="article-category">{article.category}</p>
        <h1>{article.title}</h1>
        <div className="article-body"><ReactMarkdown rehypePlugins={[rehypeSanitize]}>{article.body_markdown}</ReactMarkdown></div>
      </article>
    </main>
  );
}
