import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Search } from 'lucide-react';
import { apiRequest } from '../services/api';
import { getBlogCover } from '../services/media';

export function BlogPage() {
  const [data, setData] = useState({ featured: null, posts: [], categories: [], recent: [], pagination: { page: 1, totalPages: 1 } });
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [subEmail, setSubEmail] = useState('');
  const [subMsg, setSubMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    setPage(1);
  }, [category, search]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      category: category === 'All' ? '' : category,
      search,
      page: String(page),
      limit: '6',
    });
    apiRequest(`/api/public/blogs?${qs.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, search, page]);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setSubMsg({ type: '', text: '' });
    try {
      const res = await apiRequest('/api/public/newsletter', {
        method: 'POST',
        body: { email: subEmail },
      });
      setSubMsg({ type: 'success', text: res.message });
      setSubEmail('');
    } catch (err) {
      setSubMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div>
      <section className="page-band-subtle">
        <div className="container">
          <div className="hero-grid">
            <div>
              <h1 className="hero-title" style={{ fontSize: 'clamp(26px, 3.1vw, 40px)' }}>
                Credit Strategy, Tax Rules &amp; Borrowing Guides
              </h1>
              <p className="hero-subtitle" style={{ marginBottom: 0 }}>
                Independent playbooks prepared by our Thane West underwriting and financial advisory desk.
              </p>
            </div>

            {data.featured && (
              <Link to={`/blog/${data.featured.slug}`} className="photo-card" style={{ background: 'var(--bg-surface)' }}>
                <div className="photo-card-media" style={{ maxHeight: 175 }}>
                  <img src={getBlogCover(data.featured)} alt={data.featured.title} />
                </div>
                <div className="photo-card-body">
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--cobalt-700)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                      Featured Guide
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: 18, color: 'var(--navy-950)' }}>{data.featured.title}</h3>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>{data.featured.excerpt}</p>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--cobalt-700)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    Read Guide <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>

      {/* Main Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 310px', gap: 28, alignItems: 'start' }} className="blog-responsive-grid">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['All', ...(data.categories || [])].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`btn btn-sm ${category === cat ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', width: 'min(100%, 260px)' }}>
              <Search size={15} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="search"
                aria-label="Search blog articles"
                className="form-control"
                style={{ paddingInlineStart: 34 }}
                placeholder="Search articles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="card-panel">Loading articles...</div>
          ) : data.posts.length === 0 ? (
            <div className="card-panel">No blog articles matched your filter.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
              {data.posts.map((post) => (
                <Link key={post.slug} to={`/blog/${post.slug}`} className="photo-card">
                  <div className="photo-card-media">
                    <img src={getBlogCover(post)} alt={post.title} loading="lazy" />
                  </div>
                  <div className="photo-card-body">
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span className="tag-badge blue">{post.category}</span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{post.read_time}</span>
                      </div>
                      <h2 style={{ margin: '0 0 8px', fontSize: 17.5, color: 'var(--navy-950)', lineHeight: 1.35 }}>{post.title}</h2>
                      <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>{post.excerpt}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, color: 'var(--text-muted)', paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                      <span>By {post.author_name}</span>
                      <span style={{ color: 'var(--cobalt-700)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Read <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {data.pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 22 }}>
              {Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${p === data.pagination.page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside style={{ display: 'grid', gap: 18 }}>
          <div className="card-panel" style={{ background: 'var(--bg-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Mail size={17} color="var(--cobalt-700)" />
              <h3 style={{ margin: 0, fontSize: 16.5, color: 'var(--navy-950)' }}>Rate &amp; RBI Digest</h3>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              Weekly repo rate notes and updated bank APR tables delivered directly.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'grid', gap: 10 }}>
              <input
                type="email"
                aria-label="Email address for Rate and RBI Digest"
                className="form-control"
                placeholder="you@example.com"
                required
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Subscribe</button>
            </form>
            {subMsg.text && (
              <div className={`alert-box ${subMsg.type === 'success' ? 'success' : 'error'}`} style={{ marginTop: 10 }}>
                {subMsg.text}
              </div>
            )}
          </div>

          <div className="card-panel">
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Recent Articles</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              {(data.recent || []).map((r) => (
                <Link key={r.slug} to={`/blog/${r.slug}`} style={{ display: 'block', paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 11.5, color: 'var(--cobalt-700)', fontWeight: 700 }}>{r.category}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{r.title}</div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
      </div>
    </div>
  );
}
