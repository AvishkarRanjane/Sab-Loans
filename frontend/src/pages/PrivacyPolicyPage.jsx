import React from 'react';

const SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview & DPDP Act Alignment',
    body: 'SAB Loanss, operated by Genius Softtech Pvt Ltd (GS & AS Solutions, Thane West), is committed to safeguarding borrower and channel-partner personal data in strict alignment with India’s Digital Personal Data Protection (DPDP) Act and RBI digital lending guidelines.',
  },
  {
    id: 'collection',
    title: '2. Information We Collect',
    body: 'We collect only essential KYC, financial, and contact details explicitly submitted during loan applications, EMI/eligibility sessions, career applications, or Channel Partner onboarding—including Name, Email, Mobile Number, PAN, employment profile, and uploaded PDF/DOC resumes.',
  },
  {
    id: 'usage',
    title: '3. Purpose of Processing',
    body: 'Your information is used strictly to match your credit profile with RBI-regulated partner banks/NBFCs, compute loan eligibility, verify Channel Partner commissions, and deliver real-time status notifications.',
  },
  {
    id: 'security',
    title: '4. Data Security & Storage',
    body: 'Passwords are protected with salted bcrypt hashing, API sessions use signed JWT tokens with role-based access enforcement, and all input payloads are validated and parameterized against SQL injection and XSS.',
  },
  {
    id: 'contact',
    title: '5. Grievance Officer & Contact',
    body: 'For privacy inquiries, data correction, or deletion requests, contact our Grievance Desk at info.gspvtltd@gmail.com or +91 9773848168 (Office No. 501, Vinita Corporate, Gokhale Road, Near Malhar Cinema, Thane West, Maharashtra 400602).',
  },
];

export function PrivacyPolicyPage() {
  return (
    <div>
      <section className="page-band-subtle">
        <div className="container">
          <h1 className="hero-title" style={{ fontSize: 'clamp(26px, 3vw, 36px)' }}>Privacy Policy</h1>
          <p className="hero-subtitle" style={{ marginBottom: 0 }}>
            Last Updated: December 2026 · Genius Softtech Pvt Ltd / SAB Loanss
          </p>
        </div>
      </section>

      <div className="container">

      <div className="legal-grid">
        <aside className="legal-toc">
          <strong style={{ display: 'block', fontSize: 13, marginBottom: 10, color: 'var(--text-muted)' }}>TABLE OF CONTENTS</strong>
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="legal-toc-link">
              {s.title}
            </a>
          ))}
        </aside>

        <div className="card-panel" style={{ padding: 32, display: 'grid', gap: 26 }}>
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 21, margin: '0 0 8px' }}>{s.title}</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{s.body}</p>
            </section>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
