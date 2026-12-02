import React from 'react';

const TERMS = [
  {
    id: 'role',
    title: '1. Aggregator & Credit Facilitation Role',
    body: 'SAB Loanss (Genius Softtech Pvt Ltd) operates as a digital loan comparison and origination platform connecting borrowers and certified Channel Partners with participating Banks and NBFCs. Final loan sanction, APR, and disbursement remain at the sole underwriting discretion of the lending institution.',
  },
  {
    id: 'accuracy',
    title: '2. Accuracy of Submitted Disclosures',
    body: 'Applicants and Channel Partners warrant that all PAN, income, property, gold, agricultural land, and banking disclosures provided in application forms are authentic. Misrepresentation may result in immediate rejection and partner suspension.',
  },
  {
    id: 'emi',
    title: '3. Indicative EMI & Rate Disclosures',
    body: 'Rates shown in our 13 comparison tables and Universal EMI Calculator reflect current published ranges and update as partner banks revise benchmarks or Content Admins toggle active lender offers.',
  },
  {
    id: 'partners',
    title: '4. Channel Partner Commission Policy',
    body: 'Verified Channel Partners earn agreed commission percentages strictly upon verified disbursement of referred loan applications, reconciled inside the Partner Dashboard.',
  },
  {
    id: 'jurisdiction',
    title: '5. Governing Law & Thane Jurisdiction',
    body: 'These terms are governed by the laws of India, with courts in Thane / Mumbai, Maharashtra exercising exclusive jurisdiction over disputes.',
  },
];

export function TermsPage() {
  return (
    <div>
      <section className="page-band-subtle">
        <div className="container">
          <h1 className="hero-title" style={{ fontSize: 'clamp(26px, 3vw, 36px)' }}>Terms &amp; Conditions</h1>
          <p className="hero-subtitle" style={{ marginBottom: 0 }}>
            Effective 2026 · Applicable to Borrowers, Channel Partners &amp; Portal Users
          </p>
        </div>
      </section>

      <div className="container">

      <div className="legal-grid">
        <aside className="legal-toc">
          <strong style={{ display: 'block', fontSize: 13, marginBottom: 10, color: 'var(--text-muted)' }}>SECTIONS</strong>
          {TERMS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="legal-toc-link">
              {s.title}
            </a>
          ))}
        </aside>

        <div className="card-panel" style={{ padding: 32, display: 'grid', gap: 26 }}>
          {TERMS.map((s) => (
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
