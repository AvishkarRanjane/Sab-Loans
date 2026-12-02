import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Share2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { getBlogCover } from '../services/media';

export function BlogDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest(`/api/public/blogs/${encodeURIComponent(slug)}`)
      .then((res) => {
        setPost(res.data.post);
        setRecent(res.data.recent || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return <div className="container" style={{ padding: '40px 0' }}><div className="card-panel">Loading article...</div></div>;
  }

  if (error || !post) {
    return (
      <div className="container" style={{ padding: '40px 0' }}>
        <div className="alert-box error">{error || 'Article not found.'}</div>
        <Link to="/blog" className="btn btn-outline" style={{ marginTop: 14 }}>Back to Blog</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 64 }}>
      <Link to="/blog" className="btn btn-outline btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={15} />
        <span>All Financial Articles</span>
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 28, alignItems: 'start' }} className="blog-responsive-grid">
        <article className="card-panel" style={{ padding: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <span className="tag-badge blue">{post.category}</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Eye size={14} /> {post.views_count} reads · {post.read_time}
            </span>
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 3vw, 38px)', lineHeight: 1.18, margin: '0 0 14px' }}>
            {post.title}
          </h1>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingBottom: 18, marginBottom: 22, borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <strong style={{ display: 'block', fontSize: 14 }}>{post.author_name}</strong>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{post.author_role}</span>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyLink}>
              <Share2 size={14} />
              <span>{copied ? 'Link Copied!' : 'Share Article'}</span>
            </button>
          </div>

          <p style={{ fontSize: 17, fontWeight: 500, color: 'var(--text-secondary)', marginTop: 0 }}>{post.excerpt}</p>

          <img src={getBlogCover(post)} alt={post.title} className="blog-detail-hero-img" />

          <div style={{ whiteSpace: 'pre-line', fontSize: 15.5, lineHeight: 1.75, color: 'var(--text-primary)' }}>
            {post.content}
          </div>
        </article>

        <aside className="card-panel">
          <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>More From SAB Desk</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {recent.map((r) => (
              <Link key={r.slug} to={`/blog/${r.slug}`} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                <span className="tag-badge" style={{ marginBottom: 4 }}>{r.category}</span>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{r.title}</div>
              </Link>
            ))}
          </div>
          <Link to="/apply/personal-loan" className="btn btn-primary" style={{ width: '100%', marginTop: 18 }}>
            Check Loan Eligibility
          </Link>
        </aside>
      </div>
    </div>
  );
}
