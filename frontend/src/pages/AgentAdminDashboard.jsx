import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, MessageSquare, Moon, Search, Send, ShieldCheck, Sun, Users, X, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatINR } from '../services/api';
import { Modal } from '../components/Modal';
import { useAdminDarkTheme } from '../hooks/useAdminDarkTheme';

export function AgentAdminDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [darkTheme, setDarkTheme] = useAdminDarkTheme(true);
  const [tab, setTab] = useState('agents'); // 'agents' | 'chats'
  const [overview, setOverview] = useState({ agents: [], stats: {} });
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [selectedAgent, setSelectedAgent] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'approved', commissionRate: 1.5, verificationNotes: '' });

  const [chatThreads, setChatThreads] = useState([]);
  const [activeChatAgentId, setActiveChatAgentId] = useState(null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [replyText, setReplyText] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ status: statusFilter, search });
      const res = await apiRequest(`/api/admin/agent-admin/overview?${qs.toString()}`);
      setOverview(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  const loadThreads = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/agent-admin/chats');
      setChatThreads(res.data || []);
      if (!activeChatAgentId && res.data?.length) {
        setActiveChatAgentId(res.data[0].agent_user_id);
      }
    } catch {
      // ignore
    }
  }, [activeChatAgentId]);

  const loadConversation = useCallback(async (agentUserId) => {
    if (!agentUserId) return;
    try {
      const res = await apiRequest(`/api/admin/agent-admin/chats/${agentUserId}`);
      setActiveMessages(res.data.messages || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'agent_admin') {
        navigate('/admin-login', { replace: true });
      } else {
        loadOverview();
        loadThreads();
      }
    }
  }, [authLoading, user, navigate, loadOverview, loadThreads]);

  useEffect(() => {
    if (tab === 'chats' && activeChatAgentId) {
      loadConversation(activeChatAgentId);
      const id = setInterval(() => loadConversation(activeChatAgentId), 6000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [tab, activeChatAgentId, loadConversation]);

  const openVerifyModal = (agent) => {
    setSelectedAgent(agent);
    setReviewForm({
      status: agent.status === 'pending' ? 'approved' : agent.status,
      commissionRate: agent.commission_rate || 1.25,
      verificationNotes: agent.verification_notes || '',
    });
  };

  const flashFeedback = (type, text) => {
    setFeedback({ type, text });
    if (type === 'success') setTimeout(() => setFeedback({ type: '', text: '' }), 3500);
  };

  const handleUpdateAgent = async (e) => {
    e.preventDefault();
    if (!selectedAgent) return;
    try {
      const res = await apiRequest(`/api/admin/agent-admin/agents/${selectedAgent.id}/status`, {
        method: 'PATCH',
        body: reviewForm,
      });
      setSelectedAgent(null);
      flashFeedback('success', res.message);
      loadOverview();
      loadThreads();
    } catch (err) {
      flashFeedback('error', err.message);
    }
  };

  const handleQuickAction = async (agentId, status) => {
    try {
      const res = await apiRequest(`/api/admin/agent-admin/agents/${agentId}/status`, {
        method: 'PATCH',
        body: { status, verificationNotes: `Quick ${status} by Agent Admin` },
      });
      flashFeedback('success', res.message);
      loadOverview();
      loadThreads();
    } catch (err) {
      flashFeedback('error', err.message);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeChatAgentId) return;
    try {
      await apiRequest(`/api/admin/agent-admin/chats/${activeChatAgentId}`, {
        method: 'POST',
        body: { message: replyText.trim() },
      });
      setReplyText('');
      loadConversation(activeChatAgentId);
      loadThreads();
    } catch (err) {
      flashFeedback('error', err.message);
    }
  };

  if (authLoading || loading) {
    return <div className="container" style={{ padding: 40 }}><div className="card-panel">Loading Agent Admin Console...</div></div>;
  }

  const stats = overview.stats || {};

  return (
    <div className={`portal-shell ${darkTheme ? 'admin-dark-shell' : ''}`}>
      <aside className="portal-sidebar">
        <div>
          <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
            <span className="tag-badge amber" style={{ marginBottom: 6 }}>AGENT ADMIN</span>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Partner Verification &amp; Ops</div>
          </div>

          <button type="button" className={`portal-nav-btn ${tab === 'agents' ? 'active' : ''}`} onClick={() => setTab('agents')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Users size={16} /> Agent Directory</span>
            {stats.pendingAgents > 0 && <span className="tag-badge amber">{stats.pendingAgents}</span>}
          </button>

          <button type="button" className={`portal-nav-btn ${tab === 'chats' ? 'active' : ''}`} onClick={() => setTab('chats')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MessageSquare size={16} /> Multi-Agent Chat</span>
            {stats.unreadChats > 0 && <span className="tag-badge amber">{stats.unreadChats}</span>}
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
          <div className={`alert-box ${feedback.type === 'success' ? 'success' : 'error'}`} style={{ marginBottom: 16 }}>
            {feedback.text}
          </div>
        )}
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 18px' }}>
          Agent Operations &amp; Verification Console
        </h1>

        <div className="kpi-grid tabular-nums">
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Total Partners</div>
            <div className="kpi-value">{stats.totalAgents || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Pending Approval</div>
            <div className="kpi-value" style={{ color: 'var(--amber-600)' }}>{stats.pendingAgents || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Approved Partners</div>
            <div className="kpi-value" style={{ color: 'var(--emerald-700)' }}>{stats.approvedAgents || 0}</div>
          </div>
          <div className="kpi-card">
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Rejected</div>
            <div className="kpi-value" style={{ color: 'var(--rose-600)' }}>{stats.rejectedAgents || 0}</div>
          </div>
        </div>

        {tab === 'agents' ? (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Channel Partners KYC Queue</h2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', top: '50%', insetInlineStart: 10, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="search"
                    className="form-control"
                    style={{ paddingInlineStart: 32 }}
                    placeholder="Search agent, code, city..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select className="form-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table tabular-nums">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Partner &amp; Agency</th>
                    <th>City / PAN</th>
                    <th>Commission</th>
                    <th>Earnings</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.agents.map((a) => (
                    <tr key={a.id}>
                      <td className="font-mono"><strong>{a.agent_code}</strong></td>
                      <td>
                        <div><strong>{a.name}</strong></div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.agency_name} · {a.email}</div>
                      </td>
                      <td>
                        <div>{a.city || '—'}</div>
                        <div className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.pan_number || '—'}</div>
                      </td>
                      <td>{a.commission_rate}%</td>
                      <td>{formatINR(a.total_earnings)}</td>
                      <td>
                        <span className={`tag-badge ${a.status === 'approved' ? 'green' : a.status === 'rejected' ? 'red' : 'amber'}`}>
                          {a.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {a.status !== 'approved' && (
                            <button type="button" className="btn btn-emerald btn-sm" onClick={() => handleQuickAction(a.id, 'approved')}>
                              <CheckCircle2 size={14} /> Approve
                            </button>
                          )}
                          {a.status !== 'rejected' && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleQuickAction(a.id, 'rejected')}>
                              <XCircle size={14} /> Reject
                            </button>
                          )}
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openVerifyModal(a)}>
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="chat-layout">
            <div className="chat-list">
              <div style={{ padding: '12px 16px', fontWeight: 700, borderBottom: '1px solid var(--border-subtle)', fontSize: 14 }}>
                Verified Partners ({chatThreads.length})
              </div>
              {chatThreads.map((t) => (
                <button
                  key={t.agent_user_id}
                  type="button"
                  className={`chat-agent-row ${activeChatAgentId === t.agent_user_id ? 'active' : ''}`}
                  onClick={() => setActiveChatAgentId(t.agent_user_id)}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.last_message ? t.last_message.slice(0, 36) : t.agent_code}</div>
                  </div>
                  {t.unread_count > 0 && <span className="tag-badge amber">{t.unread_count}</span>}
                </button>
              ))}
            </div>

            <div className="chat-pane">
              <div className="chat-messages">
                {activeMessages.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', margin: 'auto' }}>No messages in this thread yet.</p>
                ) : (
                  activeMessages.map((m) => (
                    <div key={m.id} className={`msg-bubble ${m.sender_role === 'agent_admin' ? 'self' : 'other'}`}>
                      <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 3 }}>
                        {m.sender_role === 'agent_admin' ? 'You (Admin)' : m.sender_name}
                      </div>
                      <div>{m.message_text}</div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 10, padding: 14, borderTop: '1px solid var(--border-subtle)' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Write reply to partner..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <Send size={15} /> Reply
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      <Modal
        open={Boolean(selectedAgent)}
        onClose={() => setSelectedAgent(null)}
        ariaLabel="Verify Agent"
      >
        {selectedAgent && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>
                <ShieldCheck size={20} style={{ display: 'inline', marginInlineEnd: 8 }} />
                Verify Partner: {selectedAgent.name}
              </h3>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setSelectedAgent(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateAgent} className="form-grid">
              <div className="form-group">
                <label htmlFor="ag-adm-status" className="form-label">Verification Status</label>
                <select id="ag-adm-status" className="form-control" value={reviewForm.status} onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ag-adm-comm" className="form-label">Commission Rate (%)</label>
                <input
                  id="ag-adm-comm"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="form-control tabular-nums"
                  value={reviewForm.commissionRate}
                  onChange={(e) => setReviewForm((p) => ({ ...p, commissionRate: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group full">
                <label htmlFor="ag-adm-notes" className="form-label">KYC Verification Notes</label>
                <textarea
                  id="ag-adm-notes"
                  rows={3}
                  className="form-control"
                  value={reviewForm.verificationNotes}
                  onChange={(e) => setReviewForm((p) => ({ ...p, verificationNotes: e.target.value }))}
                />
              </div>
              <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setSelectedAgent(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Verification</button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
