import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function AdminLoginPage() {
  const { user, saveSession } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('agent_admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user?.role === 'agent_admin') navigate('/agent-admin', { replace: true });
    if (user?.role === 'content_admin') navigate('/content-admin', { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/admin/login', {
        method: 'POST',
        body: { email, password, role },
      });
      saveSession({ token: res.data.token, user: res.data.user });
      navigate(role === 'agent_admin' ? '/agent-admin' : '/content-admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 40, paddingBottom: 64 }}>
      <div className="auth-split-grid">
        <div className="auth-info-panel">
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, margin: '0 0 12px', color: 'var(--navy-950)' }}>
              SAB Loanss Role-Based Admin Console
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, margin: '0 0 22px', lineHeight: 1.6 }}>
              Choose your operational role to manage Channel Partner KYC verification &amp; chats, or manage Banners, Blogs, Bank Visibility &amp; Loan Approvals.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 10, background: 'var(--bg-surface)', padding: 16, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>Demo Admin Quick-Fill</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setRole('agent_admin');
                  setEmail('agentadmin@sabloanss.in');
                  setPassword('Admin@123');
                }}
              >
                Fill Agent Admin
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setRole('content_admin');
                  setEmail('contentadmin@sabloanss.in');
                  setPassword('Admin@123');
                }}
              >
                Fill Content Admin
              </button>
            </div>
          </div>
        </div>

        <div className="card-panel" style={{ padding: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <ShieldCheck size={24} color="var(--cobalt-700)" />
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, margin: 0 }}>Admin Sign In</h2>
          </div>
          <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'var(--text-muted)' }}>
            Strict role verification enforced by JWT &amp; server RBAC middleware.
          </p>

          {error && <div className="alert-box error" style={{ marginBottom: 14 }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="adm-role" className="form-label">Admin Role</label>
              <select id="adm-role" className="form-control" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="agent_admin">Agent Admin (Partner KYC &amp; Support Chat)</option>
                <option value="content_admin">Content Admin (Banners, Blogs, Banks &amp; Approvals)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="adm-email" className="form-label">Admin Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="adm-email"
                  type="email"
                  className="form-control"
                  style={{ paddingInlineStart: 36 }}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="adm-pass" className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="adm-pass"
                  type="password"
                  className="form-control"
                  style={{ paddingInlineStart: 36 }}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
              <span>{busy ? 'Authenticating...' : 'Enter Admin Console'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
