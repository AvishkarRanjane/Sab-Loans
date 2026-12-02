import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Eye,
  EyeOff,
  FileCheck2,
  Image as ImageIcon,
  LogOut,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatINR, formatINRCompact } from '../services/api';
import { Modal } from '../components/Modal';
import { useAdminDarkTheme } from '../hooks/useAdminDarkTheme';

const DEFAULT_BANK_FORM = {
  bank_name: '',
  bank_code: '',
  interest_rate_min: 9.5,
  interest_rate_max: 14.0,
  processing_fee: '1.00% + GST',
  max_tenure_years: 5,
  min_loan_amount: 50000,
  max_loan_amount: 5000000,
  approval_time: '24-48 Hours',
  special_offers: '',
};

const DEFAULT_BANNER_FORM = {
  id: null,
  title: '',
  subtitle: '',
  cta_text: 'Apply Now',
  cta_link: '/apply/personal-loan',
  badge_text: 'Featured',
  slide_theme: 'slide-bg-0',
  media_url: '/images/home-loan-family.jpg',
};

const DEFAULT_BLOG_FORM = {
  id: null,
  title: '',
  excerpt: '',
  content: '',
  category: 'Personal Finance',
  author_name: 'SAB Advisory Desk',
  read_time: '5 min read',
  cover_image: '/images/advisory-office.jpg',
  is_featured: false,
};

export function ContentAdminDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [darkTheme, setDarkTheme] = useAdminDarkTheme(true);
  const [tab, setTab] = useState('analytics'); // 'analytics' | 'applications' | 'banks' | 'banners' | 'blogs' | 'careers'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Bank Visibility Drawer/Modal
  const [selectedLoanSlug, setSelectedLoanSlug] = useState('personal-loan');
  const [loanBanks, setLoanBanks] = useState([]);
  const [addBankForm, setAddBankForm] = useState(DEFAULT_BANK_FORM);

  // Banner Modal
  const [bannerModal, setBannerModal] = useState(false);
  const [bannerForm, setBannerForm] = useState(DEFAULT_BANNER_FORM);

  // Blog Modal
  const [blogModal, setBlogModal] = useState(false);
  const [blogForm, setBlogForm] = useState(DEFAULT_BLOG_FORM);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/content/overview');
      setData(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLoanBanks = useCallback(async (slug) => {
    try {
      const res = await apiRequest(`/api/admin/content/loans/${encodeURIComponent(slug)}/banks`);
      setLoanBanks(res.data.banks || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'content_admin') {
        navigate('/admin-login', { replace: true });
      } else {
        loadOverview();
        loadLoanBanks(selectedLoanSlug);
      }
    }
  }, [authLoading, user, navigate, loadOverview, loadLoanBanks, selectedLoanSlug]);

  const flashFeedback = (text, type = 'success') => {
    setFeedback({ type, text });
    if (type === 'success') {
      setTimeout(() => setFeedback({ type: '', text: '' }), 3500);
    }
  };

  const handleUploadMedia = async (file, onSuccess) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      flashFeedback('Image file exceeds 5 MB limit.', 'error');
      return;
    }
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest('/api/admin/content/upload-media', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      onSuccess(res.data.url);
      flashFeedback(`Image uploaded: ${res.data.filename}`);
    } catch (err) {
      flashFeedback(err.message, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAppStatus = async (appId, status) => {
    try {
      const res = await apiRequest(`/api/admin/content/applications/${appId}/status`, {
        method: 'PATCH',
        body: { status, adminRemarks: `Updated to ${status} by Content Admin` },
      });
      flashFeedback(res.message);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleToggleBank = async (bankId) => {
    try {
      const res = await apiRequest(`/api/admin/content/banks/${bankId}/toggle`, { method: 'PATCH' });
      flashFeedback(res.message);
      loadLoanBanks(selectedLoanSlug);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleDeleteBank = async (bankId) => {
    try {
      const res = await apiRequest(`/api/admin/content/banks/${bankId}`, { method: 'DELETE' });
      flashFeedback(res.message);
      loadLoanBanks(selectedLoanSlug);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleAddBank = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/admin/content/banks', {
        method: 'POST',
        body: { ...addBankForm, loan_slug: selectedLoanSlug },
      });
      flashFeedback(res.message);
      setAddBankForm(DEFAULT_BANK_FORM);
      loadLoanBanks(selectedLoanSlug);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    try {
      if (bannerForm.id) {
        await apiRequest(`/api/admin/content/banners/${bannerForm.id}`, { method: 'PUT', body: bannerForm });
        flashFeedback('Banner updated.');
      } else {
        await apiRequest('/api/admin/content/banners', { method: 'POST', body: bannerForm });
        flashFeedback('Banner created.');
      }
      setBannerModal(false);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleToggleBanner = async (id) => {
    try {
      const res = await apiRequest(`/api/admin/content/banners/${id}/toggle`, { method: 'PATCH' });
      flashFeedback(res.message);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleDeleteBanner = async (id) => {
    try {
      await apiRequest(`/api/admin/content/banners/${id}`, { method: 'DELETE' });
      flashFeedback('Banner deleted.');
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    try {
      if (blogForm.id) {
        await apiRequest(`/api/admin/content/blogs/${blogForm.id}`, { method: 'PUT', body: blogForm });
        flashFeedback('Blog post updated.');
      } else {
        await apiRequest('/api/admin/content/blogs', { method: 'POST', body: blogForm });
        flashFeedback('Blog post published.');
      }
      setBlogModal(false);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleDeleteBlog = async (id) => {
    try {
      await apiRequest(`/api/admin/content/blogs/${id}`, { method: 'DELETE' });
      flashFeedback('Blog post deleted.');
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  const handleJobAppStatus = async (id, status) => {
    try {
      const res = await apiRequest(`/api/admin/content/careers/applications/${id}`, {
        method: 'PATCH',
        body: { status },
      });
      flashFeedback(res.message);
      loadOverview();
    } catch (err) {
      flashFeedback(err.message, 'error');
    }
  };

  if (authLoading || loading) {
    return <div className="container" style={{ padding: 40 }}><div className="card-panel">Loading Content Admin Console...</div></div>;
  }

  const stats = data?.stats || {};
  const byCategory = data?.analytics?.byCategory || [];
  const maxCatCount = Math.max(1, ...byCategory.map((c) => c.count));

  return (
    <div className={`portal-shell ${darkTheme ? 'admin-dark-shell' : ''}`}>
      <aside className="portal-sidebar">
        <div>
          <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
            <span className="tag-badge amber" style={{ marginBottom: 6 }}>CONTENT ADMIN</span>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>CMS, Banks &amp; Approvals</div>
          </div>

          <button type="button" className={`portal-nav-btn ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><BarChart3 size={16} /> Analytics</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'applications' ? 'active' : ''}`} onClick={() => setTab('applications')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><FileCheck2 size={16} /> Loan Approvals</span>
            {stats.pendingApplications > 0 && <span className="tag-badge amber">{stats.pendingApplications}</span>}
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'banks' ? 'active' : ''}`} onClick={() => setTab('banks')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Building2 size={16} /> Bank Visibility</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'banners' ? 'active' : ''}`} onClick={() => setTab('banners')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ImageIcon size={16} /> Hero Banners</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'blogs' ? 'active' : ''}`} onClick={() => setTab('blogs')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><BookOpen size={16} /> Blog CMS</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'careers' ? 'active' : ''}`} onClick={() => setTab('careers')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Briefcase size={16} /> HR &amp; Subscribers</span>
          </button>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          <button type="button" className="portal-nav-btn" onClick={() => setDarkTheme((d) => !d)}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {darkTheme ? <Sun size={16} /> : <Moon size={16} />}
              {darkTheme ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>
          <button
            type="button"
            className="portal-nav-btn"
            style={{ color: '#fca5a5' }}
            onClick={() => {
              logout();
              navigate('/admin-login');
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LogOut size={16} /> Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="portal-main">
        {feedback.text && (
          <div className={`alert-box ${feedback.type === 'error' ? 'error' : 'success'}`} style={{ marginBottom: 16 }}>
            {feedback.text}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: 0 }}>Content &amp; Lending Control Center</h1>
          <span className="tag-badge blue">Total Volume: {formatINRCompact(stats.totalVolume || 0)}</span>
        </div>

        <div className="kpi-grid tabular-nums">
          <div className="kpi-card">
            <div className="text-muted" style={{ fontSize: 12.5 }}>Applications</div>
            <div className="kpi-value">{stats.totalApplications || 0}</div>
          </div>
          <div className="kpi-card">
            <div className="text-muted" style={{ fontSize: 12.5 }}>Pending Queue</div>
            <div className="kpi-value" style={{ color: '#f59e0b' }}>{stats.pendingApplications || 0}</div>
          </div>
          <div className="kpi-card">
            <div className="text-muted" style={{ fontSize: 12.5 }}>Active Banners</div>
            <div className="kpi-value">{stats.activeBanners || 0}</div>
          </div>
          <div className="kpi-card">
            <div className="text-muted" style={{ fontSize: 12.5 }}>Published Blogs</div>
            <div className="kpi-value">{stats.publishedBlogs || 0}</div>
          </div>
        </div>

        {tab === 'analytics' && (
          <div className="card-panel">
            <h2 style={{ margin: '0 0 18px', fontSize: 18 }}>Loan Applications by Category</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              {byCategory.map((c) => (
                <div key={c.name} style={{ display: 'grid', gridTemplateColumns: '170px 1fr 48px', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{c.name}</span>
                  <div style={{ height: 12, borderRadius: 999, background: darkTheme ? '#1e293b' : '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round((c.count / maxCatCount) * 100)}%`, height: '100%', background: '#3b82f6', borderRadius: 999 }} />
                  </div>
                  <strong className="tabular-nums" style={{ textAlign: 'end' }}>{c.count}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'applications' && (
          <div className="card-panel">
            <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>Loan Application Approvals</h2>
            <div className="table-wrap">
              <table className="data-table tabular-nums">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Applicant / Source</th>
                    <th>Loan &amp; Bank</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.applications || []).map((a) => (
                    <tr key={a.id}>
                      <td className="font-mono id-col"><strong>{a.application_number}</strong></td>
                      <td>
                        <div><strong>{a.applicant_name}</strong></div>
                        <div style={{ fontSize: 12 }} className="text-muted">
                          {a.agent_name ? `Agent: ${a.agent_name}` : a.applicant_email}
                        </div>
                      </td>
                      <td>{a.loan_name} · {a.preferred_bank}</td>
                      <td>{formatINR(a.requested_amount)}</td>
                      <td>
                        <span className={`tag-badge ${a.status === 'approved' || a.status === 'disbursed' ? 'green' : a.status === 'rejected' ? 'red' : 'amber'}`}>
                          {a.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={a.status === 'approved' || a.status === 'disbursed'}
                            onClick={() => handleAppStatus(a.id, 'approved')}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-emerald btn-sm"
                            disabled={a.status === 'disbursed' || a.status === 'rejected'}
                            onClick={() => handleAppStatus(a.id, 'disbursed')}
                          >
                            Disburse
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={a.status === 'rejected' || a.status === 'disbursed'}
                            onClick={() => handleAppStatus(a.id, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'banks' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="card-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>Bank Offer Visibility Control (13 Categories)</h2>
                <select
                  className="form-control"
                  style={{ width: 'auto' }}
                  value={selectedLoanSlug}
                  onChange={(e) => setSelectedLoanSlug(e.target.value)}
                >
                  {(data?.loans || []).map((l) => (
                    <option key={l.slug} value={l.slug}>
                      {l.name} ({l.visible_banks}/{l.total_banks} visible)
                    </option>
                  ))}
                </select>
              </div>

              <div className="table-wrap">
                <table className="data-table tabular-nums">
                  <thead>
                    <tr>
                      <th>Bank</th>
                      <th>Rate Range</th>
                      <th>Processing Fee</th>
                      <th>Public Status</th>
                      <th>Toggle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loanBanks.map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.bank_name}</strong></td>
                        <td>{b.interest_rate_min}% – {b.interest_rate_max}%</td>
                        <td>{b.processing_fee}</td>
                        <td>
                          <span className={`tag-badge ${b.is_visible ? 'green' : 'red'}`}>
                            {b.is_visible ? 'Visible' : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${b.is_visible ? 'btn-danger' : 'btn-emerald'}`}
                              onClick={() => handleToggleBank(b.id)}
                            >
                              {b.is_visible ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Show</>}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              aria-label={`Delete ${b.bank_name}`}
                              onClick={() => handleDeleteBank(b.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-panel">
              <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Add Bank Offer to {selectedLoanSlug}</h3>
              <form onSubmit={handleAddBank} className="form-grid">
                <div className="form-group">
                  <label htmlFor="bank-name" className="form-label">Bank / NBFC Name *</label>
                  <input id="bank-name" type="text" className="form-control" required value={addBankForm.bank_name} onChange={(e) => setAddBankForm((p) => ({ ...p, bank_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-code" className="form-label">Short Bank Code</label>
                  <input id="bank-code" type="text" maxLength={12} className="form-control font-mono" placeholder="e.g. HDFC" value={addBankForm.bank_code} onChange={(e) => setAddBankForm((p) => ({ ...p, bank_code: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-min-rate" className="form-label">Min Rate (%)</label>
                  <input id="bank-min-rate" type="number" step="0.05" min={0} max={60} className="form-control tabular-nums" value={addBankForm.interest_rate_min} onChange={(e) => setAddBankForm((p) => ({ ...p, interest_rate_min: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-max-rate" className="form-label">Max Rate (%)</label>
                  <input id="bank-max-rate" type="number" step="0.05" min={0} max={60} className="form-control tabular-nums" value={addBankForm.interest_rate_max} onChange={(e) => setAddBankForm((p) => ({ ...p, interest_rate_max: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-fee" className="form-label">Processing Fee</label>
                  <input id="bank-fee" type="text" className="form-control" value={addBankForm.processing_fee} onChange={(e) => setAddBankForm((p) => ({ ...p, processing_fee: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-tenure" className="form-label">Max Tenure (Years)</label>
                  <input id="bank-tenure" type="number" min={1} max={35} className="form-control tabular-nums" value={addBankForm.max_tenure_years} onChange={(e) => setAddBankForm((p) => ({ ...p, max_tenure_years: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-min-amt" className="form-label">Min Loan Amount (₹)</label>
                  <input id="bank-min-amt" type="number" min={1000} step={5000} className="form-control tabular-nums" value={addBankForm.min_loan_amount} onChange={(e) => setAddBankForm((p) => ({ ...p, min_loan_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-max-amt" className="form-label">Max Loan Amount (₹)</label>
                  <input id="bank-max-amt" type="number" min={10000} step={50000} className="form-control tabular-nums" value={addBankForm.max_loan_amount} onChange={(e) => setAddBankForm((p) => ({ ...p, max_loan_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-turnaround" className="form-label">Approval Turnaround</label>
                  <input id="bank-turnaround" type="text" className="form-control" placeholder="e.g. 24 Hours" value={addBankForm.approval_time} onChange={(e) => setAddBankForm((p) => ({ ...p, approval_time: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="bank-offer" className="form-label">Special Offer Highlight</label>
                  <input id="bank-offer" type="text" className="form-control" placeholder="e.g. Zero foreclosure after 12 EMIs" value={addBankForm.special_offers} onChange={(e) => setAddBankForm((p) => ({ ...p, special_offers: e.target.value }))} />
                </div>
                <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Bank Offer</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {tab === 'banners' && (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Hero Carousel Banners</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setBannerForm(DEFAULT_BANNER_FORM);
                  setBannerModal(true);
                }}
              >
                <Plus size={15} /> Add Banner
              </button>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {(data?.banners || []).map((b) => (
                <div key={b.id} style={{ padding: 14, borderRadius: 12, border: '1px solid rgba(148,163,184,0.22)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div>
                    <span className={`tag-badge ${b.is_active ? 'green' : 'red'}`} style={{ marginBottom: 6 }}>
                      {b.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <strong style={{ display: 'block', fontSize: 16 }}>{b.title}</strong>
                    <div style={{ fontSize: 13 }} className="text-muted">{b.subtitle}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleBanner(b.id)}>
                      {b.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setBannerForm({ ...DEFAULT_BANNER_FORM, ...b });
                        setBannerModal(true);
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete banner ${b.title}`} onClick={() => handleDeleteBanner(b.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'blogs' && (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Financial Insights Blog CMS</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setBlogForm(DEFAULT_BLOG_FORM);
                  setBlogModal(true);
                }}
              >
                <Plus size={15} /> Publish New Article
              </button>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {(data?.blogs || []).map((post) => (
                <div key={post.id} style={{ padding: 14, borderRadius: 12, border: '1px solid rgba(148,163,184,0.22)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div>
                    <span className="tag-badge blue" style={{ marginBottom: 4 }}>{post.category}</span>
                    <strong style={{ display: 'block', fontSize: 16 }}>{post.title}</strong>
                    <div style={{ fontSize: 12.5 }} className="text-muted">{post.author_name} · {post.views_count} reads</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setBlogForm({ ...DEFAULT_BLOG_FORM, ...post });
                        setBlogModal(true);
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" aria-label={`Delete post ${post.title}`} onClick={() => handleDeleteBlog(post.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'careers' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="card-panel">
              <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>Career Applicants ({data?.jobApplications?.length || 0})</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Role</th>
                      <th>Resume</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.jobApplications || []).map((ja) => (
                      <tr key={ja.id}>
                        <td>
                          <strong>{ja.full_name}</strong>
                          <div style={{ fontSize: 12 }} className="text-muted">{ja.email} · {ja.phone}</div>
                        </td>
                        <td>{ja.job_title}</td>
                        <td>
                          {ja.resume_path ? (
                            <a href={ja.resume_path} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', color: '#60a5fa' }}>
                              {ja.resume_filename || 'View Resume'}
                            </a>
                          ) : '—'}
                        </td>
                        <td><span className="tag-badge blue">{ja.status}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="btn btn-emerald btn-sm" onClick={() => handleJobAppStatus(ja.id, 'shortlisted')}>Shortlist</button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleJobAppStatus(ja.id, 'interview')}>Interview</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-panel">
              <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Newsletter Subscribers ({data?.subscribers?.length || 0})</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(data?.subscribers || []).map((s) => (
                  <span key={s.id} className="tag-badge blue">{s.email}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Banner Modal */}
      <Modal
        open={bannerModal}
        onClose={() => setBannerModal(false)}
        ariaLabel={bannerForm.id ? 'Edit Hero Banner' : 'Create Hero Banner'}
      >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>{bannerForm.id ? 'Edit Hero Banner' : 'Create Hero Banner'}</h3>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setBannerModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveBanner} className="form-grid">
              <div className="form-group full">
                <label htmlFor="bn-title" className="form-label">Headline *</label>
                <input id="bn-title" type="text" className="form-control" required value={bannerForm.title} onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group full">
                <label htmlFor="bn-sub" className="form-label">Subtitle *</label>
                <textarea id="bn-sub" rows={2} className="form-control" required value={bannerForm.subtitle} onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bn-cta-txt" className="form-label">CTA Label</label>
                <input id="bn-cta-txt" type="text" className="form-control" value={bannerForm.cta_text} onChange={(e) => setBannerForm((p) => ({ ...p, cta_text: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bn-cta-lnk" className="form-label">CTA Link</label>
                <input id="bn-cta-lnk" type="text" className="form-control" value={bannerForm.cta_link} onChange={(e) => setBannerForm((p) => ({ ...p, cta_link: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bn-badge" className="form-label">Badge Label</label>
                <input id="bn-badge" type="text" className="form-control" value={bannerForm.badge_text} onChange={(e) => setBannerForm((p) => ({ ...p, badge_text: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bn-theme" className="form-label">Slide Theme</label>
                <select id="bn-theme" className="form-control" value={bannerForm.slide_theme} onChange={(e) => setBannerForm((p) => ({ ...p, slide_theme: e.target.value }))}>
                  <option value="slide-bg-0">Royal Navy</option>
                  <option value="slide-bg-1">Gold Reserve</option>
                  <option value="slide-bg-2">Emerald MSME</option>
                  <option value="slide-bg-3">Coastal Teal</option>
                </select>
              </div>
              <div className="form-group full">
                <label htmlFor="bn-media-url" className="form-label">Banner Image URL or Upload</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input id="bn-media-url" type="text" className="form-control" style={{ flex: 1 }} placeholder="/images/home-loan-family.jpg" value={bannerForm.media_url || ''} onChange={(e) => setBannerForm((p) => ({ ...p, media_url: e.target.value }))} />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) => handleUploadMedia(e.target.files?.[0], (url) => setBannerForm((p) => ({ ...p, media_url: url })))}
                    />
                  </label>
                </div>
                {bannerForm.media_url && (
                  <img src={bannerForm.media_url} alt="Banner preview" style={{ marginTop: 8, width: 160, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(148,163,184,0.25)' }} />
                )}
              </div>
              <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setBannerModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={uploadingMedia}>Save Banner</button>
              </div>
            </form>
      </Modal>

      {/* Blog Modal */}
      <Modal
        open={blogModal}
        onClose={() => setBlogModal(false)}
        ariaLabel={blogForm.id ? 'Edit Article' : 'Publish New Article'}
      >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>{blogForm.id ? 'Edit Article' : 'Publish New Article'}</h3>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setBlogModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveBlog} className="form-grid">
              <div className="form-group full">
                <label htmlFor="bg-title" className="form-label">Article Title *</label>
                <input id="bg-title" type="text" className="form-control" required value={blogForm.title} onChange={(e) => setBlogForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bg-cat" className="form-label">Category</label>
                <input id="bg-cat" type="text" className="form-control" value={blogForm.category} onChange={(e) => setBlogForm((p) => ({ ...p, category: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bg-read" className="form-label">Read Time</label>
                <input id="bg-read" type="text" className="form-control" value={blogForm.read_time} onChange={(e) => setBlogForm((p) => ({ ...p, read_time: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="bg-author" className="form-label">Author Name</label>
                <input id="bg-author" type="text" className="form-control" value={blogForm.author_name} onChange={(e) => setBlogForm((p) => ({ ...p, author_name: e.target.value }))} />
              </div>
              <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                <label htmlFor="bg-featured" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13.5, fontWeight: 600 }}>
                  <input id="bg-featured" type="checkbox" checked={Boolean(blogForm.is_featured)} onChange={(e) => setBlogForm((p) => ({ ...p, is_featured: e.target.checked }))} />
                  <span>Mark as Featured Guide</span>
                </label>
              </div>
              <div className="form-group full">
                <label htmlFor="bg-cover-url" className="form-label">Cover Image URL or Upload</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input id="bg-cover-url" type="text" className="form-control" style={{ flex: 1 }} placeholder="/images/advisory-office.jpg" value={blogForm.cover_image || ''} onChange={(e) => setBlogForm((p) => ({ ...p, cover_image: e.target.value }))} />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload Cover'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) => handleUploadMedia(e.target.files?.[0], (url) => setBlogForm((p) => ({ ...p, cover_image: url })))}
                    />
                  </label>
                </div>
                {blogForm.cover_image && (
                  <img src={blogForm.cover_image} alt="Cover preview" style={{ marginTop: 8, width: 160, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(148,163,184,0.25)' }} />
                )}
              </div>
              <div className="form-group full">
                <label htmlFor="bg-excerpt" className="form-label">Excerpt *</label>
                <textarea id="bg-excerpt" rows={2} className="form-control" required value={blogForm.excerpt} onChange={(e) => setBlogForm((p) => ({ ...p, excerpt: e.target.value }))} />
              </div>
              <div className="form-group full">
                <label htmlFor="bg-content" className="form-label">Full Article Body *</label>
                <textarea id="bg-content" rows={5} className="form-control" required value={blogForm.content} onChange={(e) => setBlogForm((p) => ({ ...p, content: e.target.value }))} />
              </div>
              <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setBlogModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={uploadingMedia}>Save Article</button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
