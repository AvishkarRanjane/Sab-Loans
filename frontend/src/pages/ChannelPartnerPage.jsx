import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatINR } from '../services/api';

export function ChannelPartnerPage() {
  const [monthlyVolume, setMonthlyVolume] = useState(5000000);
  const [ratePct, setRatePct] = useState(1.5);
  const estimatedPayout = Math.round((monthlyVolume * ratePct) / 100);

  return (
    <div>
      <section className="page-band-subtle">
        <div className="container">
          <div className="hero-grid">
            <div>
              <h1 className="hero-title">Become a Certified Channel Partner</h1>
              <p className="hero-subtitle">
                Connect your financial advisory, CA practice, or real-estate network with 35+ RBI-regulated banks and NBFCs across 13 loan categories.
              </p>
              <div className="hero-cta-row" style={{ marginBottom: 0 }}>
                <Link to="/agent-registration" className="btn btn-primary btn-lg">
                  <span>Register as Agent Partner</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/agent-login" className="btn btn-outline btn-lg">
                  <span>Partner Sign In</span>
                </Link>
              </div>
            </div>

            <div className="quote-box">
              <div className="quote-box-header">
                <div>
                  <strong style={{ display: 'block', fontSize: 16, color: 'var(--navy-950)' }}>
                    Partner Commission Estimator
                  </strong>
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Estimate monthly DSA earnings by disbursed loan volume
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Estimated Monthly Payout</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, color: 'var(--navy-900)' }} className="tabular-nums">
                  {formatINR(estimatedPayout)} / mo
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>
                  Monthly Disbursed Volume: <strong>{formatINR(monthlyVolume)}</strong>
                </label>
                <input
                  type="range"
                  min={500000}
                  max={30000000}
                  step={500000}
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                  className="emi-range"
                />
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>
                  Commission Tier: <strong>{ratePct}%</strong>
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[1.0, 1.25, 1.5, 2.0].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`btn btn-sm ${ratePct === r ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setRatePct(r)}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container section-block">
        <div className="editorial-split" style={{ marginBottom: 36 }}>
          <div>
            <img
              src="/images/business-msme.jpg"
              alt="Channel partner reviewing MSME business loan pipeline"
              className="editorial-photo-frame"
            />
            <h2 className="section-title">How Partner Distribution Works</h2>
            <p className="section-subtitle" style={{ marginBottom: 20 }}>
              100% digital onboarding with zero franchise fee. Ideal for Chartered Accountants, wealth advisors, property consultants, and independent DSAs.
            </p>
            <div style={{ display: 'grid', gap: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#0f766e" /> 1. Submit PAN &amp; Agency KYC online
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#0f766e" /> 2. Verification by Agent Operations Admin
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#0f766e" /> 3. Refer borrowers &amp; track disbursal payouts
              </div>
            </div>
            <Link to="/agent-registration" className="btn btn-primary" style={{ marginTop: 22 }}>
              Start Partner Registration
            </Link>
          </div>

          <div className="ledger-list">
            {[
              {
                num: '01',
                title: 'Transparent Disbursal Payouts',
                desc: 'Earn 1.0% to 2.0%+ on disbursed loan volumes with automated reconciliation inside your Agent Dashboard.',
              },
              {
                num: '02',
                title: 'Real-Time Referral Tracking',
                desc: 'Log client referrals in under a minute and monitor underwriting progress from Pending to Disbursed.',
              },
              {
                num: '03',
                title: 'Direct Thane West Ops Support',
                desc: 'Built-in support chat inside your partner dashboard connects directly to our Agent Admin team.',
              },
              {
                num: '04',
                title: 'Zero Franchise Deposit',
                desc: 'Free registration and immediate access to all 13 personal, home, business, gold, and agri credit lines.',
              },
            ].map((row) => (
              <div key={row.num} className="ledger-row">
                <span className="ledger-num">{row.num}</span>
                <div>
                  <strong style={{ display: 'block', fontSize: 15.5, marginBottom: 4 }}>{row.title}</strong>
                  <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{row.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
