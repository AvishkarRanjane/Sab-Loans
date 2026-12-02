import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, LayoutDashboard, LogOut, MessageSquare, Plus, Search, Send, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatINR } from '../services/api';
import { Modal } from '../components/Modal';

const LOAN_OPTIONS = [
  { slug: 'personal-loan', name: 'Personal Loan' },
  { slug: 'business-loan', name: 'Business Loan' },
  { slug: 'home-loan', name: 'Home Loan' },
  { slug: 'education-loan', name: 'Education Loan' },
  { slug: 'vehicle-loan', name: 'Vehicle Loan' },
  { slug: 'gold-loan', name: 'Gold Loan' },
  { slug: 'agriculture-loan', name: 'Agriculture Loan' },
  { slug: 'top-up-loan', name: 'Top-Up Loan' },
  { slug: 'loan-against-share', name: 'Loan Against Share' },
  { slug: 'construction-finance', name: 'Construction Finance' },
  { slug: 'group-finance', name: 'Group Finance' },
  { slug: 'instant-loan', name: 'Instant Loan' },
  { slug: 'credit-card', name: 'Credit Card' },
];

export function AgentDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('referrals'); // 'referrals' | 'chat'
  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [refForm, setRefForm] = useState({
    loanSlug: 'business-loan',
    preferredBank: 'Best Matched Lender',
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    panNumber: '',
    employmentType: 'Self-Employed',
    monthlyIncome: 120000,
    requestedAmount: 1000000,
    tenureMonths: 48,
    purpose: '',
  });
  const [refError, setRefError] = useState('');
  const [submittingRef, setSubmittingRef] = useState(false);

  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadDashboard = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ status: statusFilter, search });
      const res = await apiRequest(`/api/agent/dashboard?${qs.toString()}`);
      setData(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  const loadChat = useCallback(async () => {
    try {
      const res = await apiRequest('/api/agent/chat');
      setMessages(res.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'agent') {
        navigate('/agent-login', { replace: true });
      } else {
        loadDashboard();
        loadChat();
      }
    }
  }, [authLoading, user, navigate, loadDashboard, loadChat]);

  useEffect(() => {
    if (tab !== 'chat') return undefined;
    loadChat();
    const id = setInterval(loadChat, 6000);
    return () => clearInterval(id);
  }, [tab, loadChat]);

  const handleSubmitReferral = async (e) => {
    e.preventDefault();
    setSubmittingRef(true);
    setRefError('');
    try {
      await apiRequest('/api/agent/referrals', {
        method: 'POST',
        body: {
          ...refForm,
          monthlyIncome: Number(refForm.monthlyIncome),
          requestedAmount: Number(refForm.requestedAmount),
          tenureMonths: Number(refForm.tenureMonths),
        },
      });
      setModalOpen(false);
      setRefForm({
        loanSlug: 'business-loan',
        preferredBank: 'Best Matched Lender',
        applicantName: '',
        applicantEmail: '',
        applicantPhone: '',
        panNumber: '',
        employmentType: 'Self-Employed',
        monthlyIncome: 120000,
        requestedAmount: 1000000,
        tenureMonths: 48,
        purpose: '',
      });
      loadDashboard();
    } catch (err) {
      setRefError(err.message);
    } finally {
      setSubmittingRef(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setFeedback({ type: '', text: '' });
    try {
      await apiRequest('/api/agent/chat', {
        method: 'POST',
        body: { message: chatText.trim() },
      });
      setChatText('');
      loadChat();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiRequest('/api/agent/notifications/read-all', { method: 'PATCH' });
      loadDashboard();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  if (authLoading || loading) {
    return <div className="container" style={{ padding: 40 }}><div className="card-panel">Loading Partner Dashboard...</div></div>;
  }

  const profile = data?.agentProfile;
  const stats = data?.stats || {};
  const referrals = data?.referrals || [];
  const notifications = data?.notifications || [];

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div>
          <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
            <span className="tag-badge amber" style={{ marginBottom: 6 }}>{profile?.agent_code || 'PARTNER'}</span>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{profile?.agency_name}</div>
            <div style={{ fontSize: 12, color: '#fbbf24', marginTop: 4 }}>Rate: {profile?.commission_rate || 1.25}% Payout</div>
          </div>

          <button type="button" className={`portal-nav-btn ${tab === 'referrals' ? 'active' : ''}`} onClick={() => setTab('referrals')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LayoutDashboard size={16} /> Referrals &amp; Earnings</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MessageSquare size={16} /> Admin Support Chat</span>
            {data?.unreadChatCount > 0 && <span className="tag-badge amber">{data.unreadChatCount}</span>}
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Bell size={16} /> Alerts</span>
            {data?.unreadNotificationCount > 0 && <span className="tag-badge amber">{data.unreadNotificationCount}</span>}
          </button>
        </div>

        <button
          type="button"
          className="portal-nav-btn"
          style={{ color: '#fca5a5' }}
          onClick={() => {
            logout();
            navigate('/agent-login');
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LogOut size={16} /> Sign Out</span>
        </button>
      </aside>

      <main className="portal-main">
        {feedback.text && (
          <div className={`alert-box ${feedback.type === 'success' ? 'success' : 'error'}`} style={{ marginBottom: 16 }}>
            {feedback.text}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: 0 }}>Channel Partner Workspace</h1>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
              Submit referrals, monitor disbursal pipeline, and message Ops directly
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Submit New Referral
          </button>
        </div>

        <div className="kpi-grid tabular-nums">
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Total Referrals</div>
            <div className="kpi-value">{stats.totalReferrals || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>In Review / Pending</div>
            <div className="kpi-value" style={{ color: 'var(--amber-600)' }}>{stats.pendingCount || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Approved / Disbursed</div>
            <div className="kpi-value" style={{ color: 'var(--cobalt-700)' }}>{stats.approvedCount || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Earned Commission (Disbursed)</div>
            <div className="kpi-value" style={{ color: 'var(--emerald-700)' }}>{formatINR(stats.totalEarnings || 0)}</div>
          </div>
        </div>

        {tab === 'referrals' ? (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} color="var(--cobalt-700)" /> Client Referral Pipeline
              </h2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', top: '50%', insetInlineStart: 10, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="search"
                    className="form-control"
                    style={{ paddingInlineStart: 32 }}
                    placeholder="Search client or ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select className="form-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="under_review">Under Review</option>
                  <option value="approved">Approved</option>
                  <option value="disbursed">Disbursed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table tabular-nums">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Client Name</th>
                    <th>Loan Type</th>
                    <th>Amount</th>
                    <th>Est. Commission</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No referrals found.</td></tr>
                  ) : (
                    referrals.map((r) => (
                      <tr key={r.id}>
                        <td className="font-mono id-col"><strong>{r.application_number}</strong></td>
                        <td>
                          <div><strong>{r.applicant_name}</strong></div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.applicant_phone}</div>
                        </td>
                        <td>{r.loan_name}</td>
                        <td>{formatINR(r.requested_amount)}</td>
                        <td style={{ color: 'var(--emerald-700)', fontWeight: 700 }}>{formatINR(r.commission_amount)}</td>
                        <td>
                          <span className={`tag-badge ${r.status === 'disbursed' || r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}`}>
                            {r.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'notifications' ? (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Partner Updates &amp; Commission Alerts</h2>
              {data?.unreadNotificationCount > 0 && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkNotificationsRead}>
                  <CheckCheck size={14} /> Mark All Read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>No partner alerts yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle)',
                      background: n.is_read ? 'var(--bg-canvas)' : 'var(--cobalt-50)',
                    }}
                  >
                    <strong style={{ display: 'block', fontSize: 14 }}>{n.title}</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="card-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', fontWeight: 700 }}>
              Agent Operations Desk Chat
            </div>
            <div className="chat-pane" style={{ height: 460 }}>
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', margin: 'auto' }}>
                    Start a conversation with our Agent Admin desk for priority underwriting help.
                  </p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={`msg-bubble ${m.sender_role === 'agent' ? 'self' : 'other'}`}>
                      <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 3 }}>
                        {m.sender_role === 'agent' ? 'You' : `${m.sender_name} (Admin)`}
                      </div>
                      <div>{m.message_text}</div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 10, padding: 14, borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ask about referral status, docs, or payouts..."
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <Send size={16} /> Send
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* New Client Referral Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        ariaLabel="New Client Referral"
      >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>Submit New Client Referral</h3>
              <button type="button" className="btn btn-ghost" aria-label="Close" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {refError && <div className="alert-box error" style={{ marginBottom: 14 }}>{refError}</div>}
            <form onSubmit={handleSubmitReferral} className="form-grid">
              <div className="form-group">
                <label htmlFor="ref-loan" className="form-label">Loan Program</label>
                <select id="ref-loan" className="form-control" value={refForm.loanSlug} onChange={(e) => setRefForm((p) => ({ ...p, loanSlug: e.target.value }))}>
                  {LOAN_OPTIONS.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ref-name" className="form-label">Client Full Name *</label>
                <input id="ref-name" type="text" className="form-control" required value={refForm.applicantName} onChange={(e) => setRefForm((p) => ({ ...p, applicantName: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-email" className="form-label">Client Email *</label>
                <input id="ref-email" type="email" className="form-control" required value={refForm.applicantEmail} onChange={(e) => setRefForm((p) => ({ ...p, applicantEmail: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-phone" className="form-label">Client Phone *</label>
                <input id="ref-phone" type="tel" className="form-control" required value={refForm.applicantPhone} onChange={(e) => setRefForm((p) => ({ ...p, applicantPhone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-amt" className="form-label">Requested Amount (₹) *</label>
                <input id="ref-amt" type="number" min={5000} className="form-control tabular-nums" required value={refForm.requestedAmount} onChange={(e) => setRefForm((p) => ({ ...p, requestedAmount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-tenure" className="form-label">Tenure (Months) *</label>
                <input id="ref-tenure" type="number" min={3} max={360} className="form-control tabular-nums" required value={refForm.tenureMonths} onChange={(e) => setRefForm((p) => ({ ...p, tenureMonths: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-pan" className="form-label">Client PAN</label>
                <input id="ref-pan" type="text" maxLength={10} className="form-control font-mono" value={refForm.panNumber} onChange={(e) => setRefForm((p) => ({ ...p, panNumber: e.target.value.toUpperCase() }))} />
              </div>
              <div className="form-group">
                <label htmlFor="ref-purpose" className="form-label">Purpose / Note</label>
                <input id="ref-purpose" type="text" className="form-control" value={refForm.purpose} onChange={(e) => setRefForm((p) => ({ ...p, purpose: e.target.value }))} />
              </div>
              <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submittingRef}>
                  {submittingRef ? 'Submitting...' : 'Submit Client Referral'}
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
