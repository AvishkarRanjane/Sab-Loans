import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Headphones, IndianRupee, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function AgentLoginPage() {
  const { user, saveSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user?.role === 'agent') {
      navigate('/agent-dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/agent/login', {
        method: 'POST',
        body: { email, password },
      });
      saveSession({
        token: res.data.token,
        user: res.data.user,
        agentProfile: res.data.agentProfile,
      });
      navigate('/agent-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <div className="auth-split-grid">
        <div className="auth-info-panel">
          <div>
            <img
              src="/images/business-msme.jpg"
              alt="Certified channel partner reviewing loan portfolio"
              className="auth-cover-img"
            />
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, margin: '0 0 12px', color: 'var(--navy-950)' }}>
              Channel Partner Portal
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, margin: '0 0 22px', lineHeight: 1.6 }}>
              Sign in to manage client referrals, track commission payouts across 35+ partner banks, and chat directly with operations admins.
            </p>
            <div style={{ display: 'grid', gap: 12, fontSize: 14, color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <BarChart3 size={17} color="var(--cobalt-700)" />
                <span>Track referrals and sanction status in real time</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IndianRupee size={17} color="var(--cobalt-700)" />
                <span>View verified earnings and disbursal commissions</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Headphones size={17} color="var(--cobalt-700)" />
                <span>Direct operations chat with Agent Admin</span>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--bg-surface)', borderRadius: 8, padding: 14, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Demo Approved Partner</div>
            <div style={{ fontSize: 13, marginBottom: 8 }}>
              <code>agent@sabloanss.in</code> / <code>Agent@123</code>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setEmail('agent@sabloanss.in');
                setPassword('Agent@123');
              }}
            >
              Auto-Fill Demo Agent
            </button>
          </div>
        </div>

        <div className="card-panel" style={{ padding: 32 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 8px' }}>Agent Login</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5, margin: '0 0 20px' }}>
            Only verified &amp; admin-approved Channel Partners can access the dashboard.
          </p>

          {error && <div className="alert-box error" style={{ marginBottom: 14 }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="ag-login-email" className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="ag-login-email"
                  type="email"
                  className="form-control"
                  style={{ paddingInlineStart: 36 }}
                  placeholder="your.email@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="ag-login-pass" className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  id="ag-login-pass"
                  type="password"
                  className="form-control"
                  style={{ paddingInlineStart: 36 }}
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
              <span>{busy ? 'Signing In...' : 'Login to Agent Dashboard'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <p style={{ marginTop: 22, textAlign: 'center', fontSize: 13.5, color: 'var(--text-muted)' }}>
            Don&apos;t have a partner account?{' '}
            <Link to="/agent-registration" style={{ color: 'var(--cobalt-700)', fontWeight: 700 }}>
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
