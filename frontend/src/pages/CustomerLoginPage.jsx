import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, Smartphone, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function CustomerLoginPage() {
  const { saveSession, user } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'otp'
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '', city: '', password: '' });

  const [otpIdentifier, setOtpIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(0);
  const [devOtpPreview, setDevOtpPreview] = useState('');
  const [authConfig, setAuthConfig] = useState({ otpSandboxEnabled: true, googleSandboxEnabled: false });
  const otpRefs = useRef([]);

  useEffect(() => {
    let active = true;
    apiRequest('/api/public/auth-config')
      .then((res) => {
        if (active && res?.data) setAuthConfig(res.data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (user?.role === 'customer') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: loginForm,
      });
      saveSession({ token: res.data.token, user: res.data.user });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: regForm,
      });
      saveSession({ token: res.data.token, user: res.data.user });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const res = await apiRequest('/api/auth/otp/request', {
        method: 'POST',
        body: { identifier: otpIdentifier },
      });
      setOtpSent(true);
      setCountdown(60);
      setDevOtpPreview(res.data?.devOtpPreview || '');
      setInfo(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length !== 6) {
      setError('Please enter all 6 digits of the OTP.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/otp/verify', {
        method: 'POST',
        body: { identifier: otpIdentifier, otp },
      });
      saveSession({ token: res.data.token, user: res.data.user });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleFallback = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/google', {
        method: 'POST',
        body: { demoGoogle: true },
      });
      saveSession({ token: res.data.token, user: res.data.user });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <div className="auth-split-grid">
        {/* Brand Info Panel */}
        <div className="auth-info-panel">
          <div>
            <img
              src="/images/advisory-office.jpg"
              alt="Customer credit advisory session"
              className="auth-cover-img"
            />
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, margin: '0 0 12px', color: 'var(--navy-950)' }}>
              Customer Credit Workspace
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, margin: '0 0 22px', lineHeight: 1.6 }}>
              Sign in with password, 6-digit OTP, or Google to track bank approvals, review your credit score gauge, and download application summaries.
            </p>
            <div style={{ display: 'grid', gap: 10, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              <div>· Live underwriting status across 13 loan programs</div>
              <div>· Profile &amp; KYC details pre-filled for faster applications</div>
              <div>· Instant status alerts from partner lenders</div>
            </div>
          </div>

          <div style={{ background: 'var(--bg-surface)', borderRadius: 8, padding: 16, border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Demo Customer Account</div>
            <div style={{ fontSize: 13.5, marginBottom: 10 }}>
              Email: <code>customer@sabloanss.in</code> · Pass: <code>Customer@123</code>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setTab('login');
                setLoginForm({ email: 'customer@sabloanss.in', password: 'Customer@123' });
              }}
            >
              Auto-Fill Demo Customer
            </button>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="card-panel" style={{ padding: 30 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            <button type="button" className={`btn btn-sm ${tab === 'login' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setTab('login'); setError(''); }}>
              <Lock size={14} /> Password Login
            </button>
            <button type="button" className={`btn btn-sm ${tab === 'otp' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setTab('otp'); setError(''); }}>
              <Smartphone size={14} /> 6-Digit OTP
            </button>
            <button type="button" className={`btn btn-sm ${tab === 'register' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setTab('register'); setError(''); }}>
              <UserPlus size={14} /> Create Account
            </button>
          </div>

          {error && <div className="alert-box error" style={{ marginBottom: 14 }}>{error}</div>}
          {info && <div className="alert-box info" style={{ marginBottom: 14 }}>{info}</div>}

          {tab === 'login' && (
            <form onSubmit={handlePasswordLogin} style={{ display: 'grid', gap: 14 }}>
              <div className="form-group">
                <label htmlFor="cust-login-email" className="form-label">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="cust-login-email"
                    type="email"
                    className="form-control"
                    style={{ paddingInlineStart: 36 }}
                    placeholder="you@example.com"
                    required
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cust-login-pass" className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="cust-login-pass"
                    type={showPass ? 'text' : 'password'}
                    className="form-control"
                    style={{ paddingInlineStart: 36, paddingInlineEnd: 40 }}
                    placeholder="••••••••"
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPass((s) => !s)}
                    style={{ position: 'absolute', top: '50%', insetInlineEnd: 10, transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                <span>{busy ? 'Signing In...' : 'Sign In to Dashboard'}</span>
                <ArrowRight size={16} className="rtl-flip" />
              </button>
            </form>
          )}

          {tab === 'otp' && (
            <div>
              {!authConfig.otpSandboxEnabled ? (
                <div className="alert-box info" style={{ display: 'grid', gap: 10 }}>
                  <div>
                    <strong>OTP Delivery Not Configured in Production:</strong> SMS/Email OTP gateway keys are not active on this environment. Please use <strong>Password Login</strong>, <strong>Auto-Fill Demo Customer</strong>, or <strong>Create Account</strong>.
                  </div>
                  <div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setTab('login')}>
                      Switch to Password Login
                    </button>
                  </div>
                </div>
              ) : !otpSent ? (
                <form onSubmit={handleRequestOtp} style={{ display: 'grid', gap: 14 }}>
                  <div className="form-group">
                    <label htmlFor="cust-otp-id" className="form-label">Registered Email or 10-Digit Mobile</label>
                    <input
                      id="cust-otp-id"
                      type="text"
                      className="form-control"
                      placeholder="customer@sabloanss.in or 9820411223"
                      required
                      value={otpIdentifier}
                      onChange={(e) => setOtpIdentifier(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                    {busy ? 'Generating OTP...' : 'Send 6-Digit OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} style={{ display: 'grid', gap: 12 }}>
                  <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
                    Enter the 6-digit OTP sent to <strong>{otpIdentifier}</strong>
                  </div>
                  {devOtpPreview && (
                    <div className="alert-box success" style={{ justifyContent: 'center' }}>
                      <span>Sandbox OTP Code: <strong className="font-mono">{devOtpPreview}</strong></span>
                    </div>
                  )}
                  <div className="otp-inputs">
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        aria-label={`OTP digit ${i + 1}`}
                        className="otp-box"
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      />
                    ))}
                  </div>
                  <button type="submit" className="btn btn-emerald btn-lg" disabled={busy}>
                    {busy ? 'Verifying...' : 'Verify OTP & Sign In'}
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOtpSent(false)}>
                      Change Email / Phone
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={countdown > 0} onClick={handleRequestOtp}>
                      {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="form-grid">
              <div className="form-group full">
                <label htmlFor="cust-reg-name" className="form-label">Full Name *</label>
                <input
                  id="cust-reg-name"
                  type="text"
                  className="form-control"
                  required
                  value={regForm.name}
                  onChange={(e) => setRegForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="cust-reg-email" className="form-label">Email Address *</label>
                <input
                  id="cust-reg-email"
                  type="email"
                  className="form-control"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="cust-reg-phone" className="form-label">Mobile Number *</label>
                <input
                  id="cust-reg-phone"
                  type="tel"
                  className="form-control"
                  required
                  value={regForm.phone}
                  onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="cust-reg-city" className="form-label">City</label>
                <input
                  id="cust-reg-city"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Thane West"
                  value={regForm.city}
                  onChange={(e) => setRegForm((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="cust-reg-pass" className="form-label">Password (min 6 chars) *</label>
                <input
                  id="cust-reg-pass"
                  type="password"
                  className="form-control"
                  minLength={6}
                  required
                  value={regForm.password}
                  onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div className="form-group full">
                <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                  {busy ? 'Creating Account...' : 'Create Customer Account'}
                </button>
              </div>
            </form>
          )}

          {authConfig.googleSandboxEnabled && (
            <>
              <div style={{ margin: '20px 0 12px', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: 12.5 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
                <span>OR CONTINUE WITH</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
              </div>

              <button type="button" className="btn btn-outline" style={{ width: '100%' }} onClick={handleGoogleFallback} disabled={busy}>
                <span style={{ fontWeight: 800, color: '#ea4335' }}>G</span>
                <span>Continue with Google Sandbox (Demo)</span>
              </button>
            </>
          )}

          <div style={{ marginTop: 18, fontSize: 13, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/agent-login" style={{ color: 'var(--cobalt-700)', fontWeight: 600 }}>Channel Partner Login →</Link>
            <Link to="/admin-login" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Admin Portal →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
