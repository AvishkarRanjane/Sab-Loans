import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Handshake, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';

export function AgentRegistrationPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    agencyName: '',
    panNumber: '',
    aadhaarLast4: '',
    city: '',
    state: 'Maharashtra',
    experienceYears: 2,
    ifscCode: '',
    bankAccountLast4: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest('/api/auth/agent/register', {
        method: 'POST',
        body: form,
      });
      setSuccessData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 34, paddingBottom: 64 }}>
      <div className="auth-split-grid">
        <div className="auth-info-panel">
          <div>
            <img
              src="/images/business-msme.jpg"
              alt="Channel partner onboarding network"
              className="auth-cover-img"
            />
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, margin: '0 0 12px', color: 'var(--navy-950)' }}>
              Join the SAB Loanss Partner Network
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 22, lineHeight: 1.6 }}>
              Submit your agency &amp; PAN credentials. Our Agent Admin team verifies applications promptly so you can begin submitting client referrals.
            </p>
            <div style={{ display: 'grid', gap: 12, fontSize: 14, color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Handshake size={17} color="var(--cobalt-700)" />
                <span>Access all 13 retail, MSME, Gold &amp; Agri loan pipelines</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Award size={17} color="var(--cobalt-700)" />
                <span>Tiered commission payouts tracked automatically on disbursal</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={17} color="var(--cobalt-700)" />
                <span>Direct support chat inside your Agent Dashboard</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card-panel" style={{ padding: 30 }}>
          {successData ? (
            <div style={{ textAlign: 'center', padding: 18 }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--emerald-100)', color: 'var(--emerald-700)', display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
                <CheckCircle2 size={32} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 8px' }}>
                Partner Registration Received!
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
                Your Agent Code is <strong className="font-mono">{successData.agentCode}</strong>. Status: <span className="tag-badge amber">PENDING ADMIN VERIFICATION</span>
              </p>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 22 }}>
                Once an Agent Admin approves your account in the Agent Admin portal, you can sign in immediately.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <Link to="/agent-login" className="btn btn-primary">Go to Agent Login</Link>
                <Link to="/" className="btn btn-outline">Home</Link>
              </div>
            </div>
          ) : (
            <>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, margin: '0 0 6px' }}>Agent Joining Form</h2>
              <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'var(--text-muted)' }}>
                Already verified? <Link to="/agent-login" style={{ color: 'var(--cobalt-700)', fontWeight: 700 }}>Login here</Link>
              </p>

              {error && <div className="alert-box error" style={{ marginBottom: 14 }}>{error}</div>}

              <form onSubmit={handleSubmit} className="form-grid">
                <div className="form-group">
                  <label htmlFor="ag-reg-name" className="form-label">Full Name *</label>
                  <input id="ag-reg-name" type="text" className="form-control" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-agency" className="form-label">Agency / Firm Name *</label>
                  <input id="ag-reg-agency" type="text" className="form-control" required value={form.agencyName} onChange={(e) => setForm((p) => ({ ...p, agencyName: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-email" className="form-label">Email Address *</label>
                  <input id="ag-reg-email" type="email" className="form-control" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-phone" className="form-label">Mobile Number *</label>
                  <input id="ag-reg-phone" type="tel" className="form-control" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-pan" className="form-label">PAN Number</label>
                  <input id="ag-reg-pan" type="text" maxLength={10} className="form-control font-mono" placeholder="ABCDE1234F" value={form.panNumber} onChange={(e) => setForm((p) => ({ ...p, panNumber: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-aadhaar" className="form-label">Aadhaar Last 4 Digits</label>
                  <input id="ag-reg-aadhaar" type="text" maxLength={4} className="form-control font-mono" placeholder="4821" value={form.aadhaarLast4} onChange={(e) => setForm((p) => ({ ...p, aadhaarLast4: e.target.value.replace(/\D/g, '') }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-city" className="form-label">City *</label>
                  <input id="ag-reg-city" type="text" className="form-control" required value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-state" className="form-label">State *</label>
                  <input id="ag-reg-state" type="text" className="form-control" required value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-exp" className="form-label">DSA Experience (Years)</label>
                  <input id="ag-reg-exp" type="number" min={0} max={50} className="form-control" value={form.experienceYears} onChange={(e) => setForm((p) => ({ ...p, experienceYears: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="ag-reg-ifsc" className="form-label">Payout Bank IFSC</label>
                  <input id="ag-reg-ifsc" type="text" className="form-control font-mono" placeholder="HDFC0000142" value={form.ifscCode} onChange={(e) => setForm((p) => ({ ...p, ifscCode: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group full">
                  <label htmlFor="ag-reg-pass" className="form-label">Create Password (min 6 chars) *</label>
                  <input id="ag-reg-pass" type="password" className="form-control" minLength={6} required value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                    {submitting ? 'Submitting KYC...' : 'Submit Partner Registration'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
