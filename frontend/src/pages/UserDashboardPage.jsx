import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, FileText, Gauge, LayoutDashboard, LogOut, Plus, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatINR } from '../services/api';

function CreditScoreGauge({ score = 748 }) {
  const clamped = Math.max(300, Math.min(900, Number(score) || 748));
  const pct = (clamped - 300) / 600;
  const arcLen = Math.PI * 80;
  const filled = pct * arcLen;
  const band = clamped >= 750 ? 'Excellent' : clamped >= 700 ? 'Good' : clamped >= 650 ? 'Fair' : 'Needs Review';
  const color = clamped >= 750 ? '#059669' : clamped >= 700 ? '#2563eb' : '#d97706';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 0' }}>
      <svg viewBox="0 0 200 115" width="210" height="120" aria-label={`Credit score ${clamped}`}>
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#e2e8f0" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${arcLen}`}
        />
        <text x="100" y="84" textAnchor="middle" fontSize="30" fontWeight="800" fill="#0f172a">
          {clamped}
        </text>
        <text x="100" y="104" textAnchor="middle" fontSize="12" fontWeight="700" fill={color}>
          {band} (300 - 900)
        </text>
      </svg>
    </div>
  );
}

export function UserDashboardPage() {
  const { user, loading: authLoading, logout, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/customer/dashboard');
      setData(res.data);
      setProfileForm({
        name: res.data.profile.name || '',
        phone: res.data.profile.phone || '',
        pan_number: res.data.profile.pan_number || '',
        city: res.data.profile.city || '',
        employment_type: res.data.profile.employment_type || 'Salaried',
        monthly_income: res.data.profile.monthly_income || 0,
      });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'customer') {
        navigate('/login', { replace: true });
      } else {
        loadDashboard();
      }
    }
  }, [authLoading, user, navigate, loadDashboard]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      await apiRequest('/api/customer/profile', {
        method: 'PUT',
        body: profileForm,
      });
      await refreshMe();
      await loadDashboard();
      setEditingProfile(false);
      setMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/customer/notifications/read-all', { method: 'PATCH' });
      loadDashboard();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleMarkOneRead = async (id) => {
    try {
      await apiRequest(`/api/customer/notifications/${id}/read`, { method: 'PATCH' });
      loadDashboard();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  if (authLoading || loading) {
    return <div className="container" style={{ padding: 40 }}><div className="card-panel">Loading your dashboard...</div></div>;
  }

  const profile = data?.profile || user;
  const applications = data?.applications || [];
  const notifications = data?.notifications || [];
  const stats = data?.stats || {};

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div>
          <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{profile?.name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{profile?.email}</div>
          </div>

          <button type="button" className={`portal-nav-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LayoutDashboard size={16} /> Overview</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'applications' ? 'active' : ''}`} onClick={() => setTab('applications')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><FileText size={16} /> My Loans</span>
            <span className="tag-badge blue">{applications.length}</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'credit' ? 'active' : ''}`} onClick={() => setTab('credit')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Gauge size={16} /> Credit Health</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><User size={16} /> Profile &amp; KYC</span>
          </button>
          <button type="button" className={`portal-nav-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Bell size={16} /> Notifications</span>
            {data?.unreadCount > 0 && <span className="tag-badge amber">{data.unreadCount}</span>}
          </button>
        </div>

        <button
          type="button"
          className="portal-nav-btn"
          style={{ color: '#fca5a5' }}
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LogOut size={16} /> Sign Out</span>
        </button>
      </aside>

      <main className="portal-main">
        {msg.text && <div className={`alert-box ${msg.type === 'success' ? 'success' : 'error'}`} style={{ marginBottom: 16 }}>{msg.text}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: 0 }}>
              Welcome back, {profile?.name?.split(' ')[0]}
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
              Member Credit Dashboard · Real-time sanction updates
            </p>
          </div>
          <Link to="/apply/personal-loan" className="btn btn-primary">
            <Plus size={16} /> New Loan Application
          </Link>
        </div>

        {tab === 'overview' && (
          <>
            <div className="kpi-grid tabular-nums">
              <div className="kpi-card">
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Credit Score</div>
                <div className="kpi-value" style={{ color: 'var(--emerald-700)' }}>{profile?.credit_score || 748}</div>
              </div>
              <div className="kpi-card">
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Total Applications</div>
                <div className="kpi-value">{stats.totalApplications || 0}</div>
              </div>
              <div className="kpi-card">
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Approved / Disbursed</div>
                <div className="kpi-value" style={{ color: 'var(--cobalt-700)' }}>{stats.approvedCount || 0}</div>
              </div>
              <div className="kpi-card">
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Total Applied Volume</div>
                <div className="kpi-value">{formatINR(stats.totalRequested || 0)}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
              <div className="card-panel">
                <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Credit Health Dial</h3>
                <CreditScoreGauge score={profile?.credit_score} />
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
                  Scores 750+ qualify for lowest bank APR slabs across SBI, HDFC &amp; ICICI.
                </p>
              </div>

              <div className="card-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 17 }}>Recent Notifications</h3>
                  {data?.unreadCount > 0 && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
                      <CheckCheck size={14} /> Mark All Read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>No notifications yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {notifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: n.is_read ? 'var(--bg-canvas)' : 'var(--cobalt-50)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <strong style={{ display: 'block', fontSize: 13.5 }}>{n.title}</strong>
                        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{n.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {(tab === 'overview' || tab === 'applications') && (
          <div className="card-panel" style={{ marginTop: 22 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 18 }}>My Loan Applications</h3>
            {applications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 28 }}>
                <p style={{ color: 'var(--text-muted)' }}>You have not submitted any loan applications yet.</p>
                <Link to="/apply/personal-loan" className="btn btn-primary">Apply for a Loan</Link>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table tabular-nums">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Loan Program</th>
                      <th>Preferred Lender</th>
                      <th>Amount</th>
                      <th>Est. EMI</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td className="font-mono id-col"><strong>{app.application_number}</strong></td>
                        <td>{app.loan_name}</td>
                        <td>{app.preferred_bank}</td>
                        <td>{formatINR(app.requested_amount)}</td>
                        <td>{formatINR(app.estimated_emi)}/mo</td>
                        <td>
                          <span className={`tag-badge ${app.status === 'approved' || app.status === 'disbursed' ? 'green' : app.status === 'rejected' ? 'red' : 'amber'}`}>
                            {app.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'credit' && (
          <div className="card-panel">
            <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', fontSize: 22 }}>Credit Score Analysis</h3>
            <CreditScoreGauge score={profile?.credit_score} />
            <div className="form-grid" style={{ marginTop: 18 }}>
              <div className="card-panel" style={{ background: 'var(--bg-canvas)' }}>
                <strong>Repayment Track Record: High Impact</strong>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>100% on-time EMI &amp; card payments build rapid score momentum.</p>
              </div>
              <div className="card-panel" style={{ background: 'var(--bg-canvas)' }}>
                <strong>Credit Utilization Target: &lt; 30%</strong>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>Keep revolving credit card usage below 30% of sanctioned limit.</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>Profile &amp; KYC Details</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingProfile((e) => !e)}>
                {editingProfile ? 'Cancel' : 'Edit Profile'}
              </button>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="form-grid">
                <div className="form-group">
                  <label htmlFor="prof-name" className="form-label">Full Name</label>
                  <input id="prof-name" type="text" className="form-control" required value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-phone" className="form-label">Phone</label>
                  <input id="prof-phone" type="tel" className="form-control" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-pan" className="form-label">PAN Number</label>
                  <input id="prof-pan" type="text" maxLength={10} className="form-control font-mono" value={profileForm.pan_number} onChange={(e) => setProfileForm((p) => ({ ...p, pan_number: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-city" className="form-label">City</label>
                  <input id="prof-city" type="text" className="form-control" value={profileForm.city} onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-emp" className="form-label">Employment Type</label>
                  <select id="prof-emp" className="form-control" value={profileForm.employment_type} onChange={(e) => setProfileForm((p) => ({ ...p, employment_type: e.target.value }))}>
                    <option value="Salaried">Salaried</option>
                    <option value="Self-Employed">Self-Employed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="prof-income" className="form-label">Monthly Income (₹)</label>
                  <input id="prof-income" type="number" className="form-control tabular-nums" value={profileForm.monthly_income} onChange={(e) => setProfileForm((p) => ({ ...p, monthly_income: Number(e.target.value) }))} />
                </div>
                <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">Save Changes</button>
                </div>
              </form>
            ) : (
              <div className="form-grid tabular-nums">
                <div><span className="form-label">Name</span><div><strong>{profile?.name}</strong></div></div>
                <div><span className="form-label">Email</span><div><strong>{profile?.email}</strong></div></div>
                <div><span className="form-label">Phone</span><div><strong>{profile?.phone || '—'}</strong></div></div>
                <div><span className="form-label">City</span><div><strong>{profile?.city || '—'}</strong></div></div>
                <div><span className="form-label">PAN Number</span><div className="font-mono"><strong>{profile?.pan_number || '—'}</strong></div></div>
                <div><span className="form-label">Employment</span><div><strong>{profile?.employment_type || 'Salaried'}</strong></div></div>
                <div><span className="form-label">Monthly Income</span><div><strong>{formatINR(profile?.monthly_income || 0)}</strong></div></div>
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>All Notifications</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
                <CheckCheck size={14} /> Mark All Read
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {notifications.map((n) => (
                <div key={n.id} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--border-subtle)', background: n.is_read ? 'var(--bg-canvas)' : 'var(--cobalt-50)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <strong style={{ display: 'block', fontSize: 14 }}>{n.title}</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</span>
                  </div>
                  {!n.is_read && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleMarkOneRead(n.id)}>
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
