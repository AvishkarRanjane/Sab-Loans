import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest, computeEmiLocal, formatINR, formatINRCompact } from '../services/api';
import { getBlogCover, getLoanMedia } from '../services/media';
import { LoanIcon } from '../components/LoanIcon';
import { EmiCalculator } from '../components/EmiCalculator';
import { EligibilityModal } from '../components/EligibilityModal';
import { Modal } from '../components/Modal';

const LOAN_CATEGORY_GROUPS = [
  { id: 'all', label: 'All Programs' },
  {
    id: 'personal',
    label: 'Personal & Instant',
    slugs: ['personal-loan', 'instant-loan', 'credit-card', 'education-loan', 'vehicle-loan'],
  },
  {
    id: 'property',
    label: 'Home & Property',
    slugs: ['home-loan', 'top-up-loan', 'construction-finance'],
  },
  {
    id: 'business',
    label: 'Business & MSME',
    slugs: ['business-loan', 'group-finance', 'loan-against-share'],
  },
  {
    id: 'secured',
    label: 'Gold & Agriculture',
    slugs: ['gold-loan', 'agriculture-loan'],
  },
];

export function HomePage() {
  const { langCode, t } = useLanguage();
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const [loanFilter, setLoanFilter] = useState('all');
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [eligibilityMode, setEligibilityMode] = useState(null);

  // Hero Interactive Quick Quote State
  const [quoteSlug, setQuoteSlug] = useState('personal-loan');
  const [quoteAmount, setQuoteAmount] = useState(500000);
  const [quoteMonths, setQuoteMonths] = useState(36);
  const [quoteTouched, setQuoteTouched] = useState({ amount: false, months: false });
  const [heroPhotoSource, setHeroPhotoSource] = useState('quote');

  // Tracker State
  const [trackId, setTrackId] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    apiRequest('/api/public/home-data')
      .then((res) => setHomeData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const banners = homeData?.banners || [];
  const loans = homeData?.loans || [];
  const blogs = homeData?.recentBlogs || [];
  const stats = homeData?.stats || {
    disbursedCr: '₹2,400+ Cr',
    partnerBanks: '35+',
    happyBorrowers: '1.8 Lakh+',
    approvalRate: '98.4%',
  };

  useEffect(() => {
    if (paused || banners.length <= 1) return undefined;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused, banners.length]);

  const rawBanner = banners[slideIdx];
  const activeBanner =
    rawBanner && (langCode === 'en' || slideIdx > 0)
      ? rawBanner
      : {
          ...(rawBanner || {}),
          title: t('heroHeading'),
          subtitle: t('heroSubheading'),
          cta_text: t('applyNow'),
          cta_link: rawBanner?.cta_link || '/apply/personal-loan',
        };

  const selectedQuoteLoan = useMemo(
    () =>
      loans.find((l) => l.slug === quoteSlug) || {
        slug: quoteSlug,
        name: 'Personal Loan',
        min_rate: 10.25,
        min_amount: 10000,
        max_amount: 4000000,
        max_tenure_months: 72,
      },
    [loans, quoteSlug]
  );

  const safeQuoteAmount = Math.max(10000, Number(quoteAmount) || 10000);
  const safeQuoteMonths = Math.min(selectedQuoteLoan.max_tenure_months || 360, Math.max(3, Number(quoteMonths) || 12));

  const quoteEmi = useMemo(
    () =>
      computeEmiLocal({
        principal: safeQuoteAmount,
        annualRate: selectedQuoteLoan.min_rate || 10.25,
        tenureMonths: safeQuoteMonths,
      }),
    [safeQuoteAmount, selectedQuoteLoan.min_rate, safeQuoteMonths]
  );

  const filteredLoans = useMemo(() => {
    if (loanFilter === 'all') return loans;
    const group = LOAN_CATEGORY_GROUPS.find((g) => g.id === loanFilter);
    return group ? loans.filter((l) => group.slugs.includes(l.slug)) : loans;
  }, [loans, loanFilter]);

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    if (!trackId.trim()) return;
    setTracking(true);
    setTrackError('');
    setTrackResult(null);
    try {
      const res = await apiRequest(`/api/applications/track/${encodeURIComponent(trackId.trim())}`);
      setTrackResult(res.data);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTracking(false);
    }
  };

  const quotePhoto = getLoanMedia(quoteSlug);
  const heroPhoto =
    heroPhotoSource === 'banner' && activeBanner?.media_url
      ? { src: activeBanner.media_url, alt: activeBanner.title || quotePhoto.alt }
      : quotePhoto;

  return (
    <div>
      {/* Clean Banking Hero Band */}
      <section
        className="page-band-subtle"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="container">
          <div className="hero-grid">
            <div>
              <h1 className="hero-title">{activeBanner.title}</h1>
              <p className="hero-subtitle">{activeBanner.subtitle}</p>
              <div className="hero-cta-row">
                <Link to={activeBanner.cta_link || '/apply/personal-loan'} className="btn btn-primary btn-lg">
                  <span>{langCode === 'en' ? activeBanner.cta_text || t('applyNow') : t('applyNow')}</span>
                  <ArrowRight size={16} className="rtl-flip" />
                </Link>
                <Link to="/loans/personal-loan" className="btn btn-outline btn-lg">
                  <span>{t('compareBanks')}</span>
                </Link>
              </div>

              <div className="hero-facts-line tabular-nums">
                <div>
                  <div className="hero-fact-val">{stats.disbursedCr}</div>
                  <div className="hero-fact-label">Loans Facilitated</div>
                </div>
                <div>
                  <div className="hero-fact-val">{stats.partnerBanks}</div>
                  <div className="hero-fact-label">Partner Lenders</div>
                </div>
                <div>
                  <div className="hero-fact-val">{stats.happyBorrowers}</div>
                  <div className="hero-fact-label">Borrowers Served</div>
                </div>
                <div>
                  <div className="hero-fact-val">{stats.approvalRate}</div>
                  <div className="hero-fact-label">Fee Clarity</div>
                </div>
              </div>

              {banners.length > 1 && (
                <div className="banner-switcher-bar">
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    Featured Program {slideIdx + 1} of {banners.length}
                    {activeBanner.badge_text ? ` · ${activeBanner.badge_text}` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Previous slide"
                      onClick={() => {
                        setHeroPhotoSource('banner');
                        setSlideIdx((prev) => (prev - 1 + banners.length) % banners.length);
                      }}
                    >
                      <ChevronLeft size={15} className="rtl-flip" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Next slide"
                      onClick={() => {
                        setHeroPhotoSource('banner');
                        setSlideIdx((prev) => (prev + 1) % banners.length);
                      }}
                    >
                      <ChevronRight size={15} className="rtl-flip" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Instant Loan Quote Box */}
            <div className="quote-box">
              <div className="quote-box-header">
                <div>
                  <strong style={{ display: 'block', fontSize: 16, color: 'var(--navy-950)' }}>
                    {t('quickCheckTitle')}
                  </strong>
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {t('quickCheckSubtitle')}
                  </span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--emerald-700)' }}>
                  {t('fromRatePrefix')} {selectedQuoteLoan.min_rate}% p.a.
                </span>
              </div>

              <img
                src={heroPhoto.src}
                alt={heroPhoto.alt}
                className="hero-quote-photo"
              />

              <div style={{ display: 'grid', gap: 14 }}>
                <div className="form-group">
                  <label htmlFor="hero-loan-type" className="form-label">{t('loanProgram')}</label>
                  <select
                    id="hero-loan-type"
                    className="form-control"
                    value={quoteSlug}
                    onChange={(e) => {
                      const nextSlug = e.target.value;
                      const nextLoan = loans.find((l) => l.slug === nextSlug);
                      setHeroPhotoSource('quote');
                      setQuoteSlug(nextSlug);

                      const minAmt = nextLoan?.min_amount || 10000;
                      const maxAmt = nextLoan?.max_amount || 50000000;
                      const maxMos = nextLoan?.max_tenure_months || 360;

                      if (!quoteTouched.amount) {
                        const presetAmt = nextSlug === 'home-loan' ? 3500000 : nextSlug === 'gold-loan' ? 300000 : 500000;
                        setQuoteAmount(Math.min(maxAmt, Math.max(minAmt, presetAmt)));
                      } else {
                        setQuoteAmount((curr) => Math.min(maxAmt, Math.max(minAmt, Number(curr) || minAmt)));
                      }

                      if (!quoteTouched.months) {
                        const presetMos = nextSlug === 'home-loan' ? 240 : nextSlug === 'gold-loan' ? 12 : 36;
                        setQuoteMonths(Math.min(maxMos, Math.max(3, presetMos)));
                      } else {
                        setQuoteMonths((curr) => Math.min(maxMos, Math.max(3, Number(curr) || 12)));
                      }
                    }}
                  >
                    {(loans.length > 0
                      ? loans
                      : [
                          { slug: 'personal-loan', name: 'Personal Loan' },
                          { slug: 'home-loan', name: 'Home Loan' },
                          { slug: 'business-loan', name: 'Business Loan' },
                          { slug: 'gold-loan', name: 'Gold Loan' },
                        ]
                    ).map((l) => (
                      <option key={l.slug} value={l.slug}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="hero-quote-amt" className="form-label">{t('amountInr')}</label>
                    <input
                      id="hero-quote-amt"
                      type="number"
                      min={selectedQuoteLoan.min_amount || 10000}
                      max={selectedQuoteLoan.max_amount || 50000000}
                      step={25000}
                      className="form-control tabular-nums"
                      value={quoteAmount}
                      onChange={(e) => {
                        setQuoteTouched((p) => ({ ...p, amount: true }));
                        const raw = e.target.value;
                        if (raw === '') return setQuoteAmount('');
                        const v = Number(raw);
                        if (Number.isFinite(v)) setQuoteAmount(v);
                      }}
                      onBlur={() => {
                        const minA = selectedQuoteLoan.min_amount || 10000;
                        const maxA = selectedQuoteLoan.max_amount || 50000000;
                        setQuoteAmount(Math.min(maxA, Math.max(minA, Number(quoteAmount) || minA)));
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="hero-quote-months" className="form-label">{t('tenureMonthsLabel')}</label>
                    <input
                      id="hero-quote-months"
                      type="number"
                      min={3}
                      max={selectedQuoteLoan.max_tenure_months || 360}
                      className="form-control tabular-nums"
                      value={quoteMonths}
                      onChange={(e) => {
                        setQuoteTouched((p) => ({ ...p, months: true }));
                        const raw = e.target.value;
                        if (raw === '') return setQuoteMonths('');
                        const v = Number(raw);
                        if (Number.isFinite(v)) setQuoteMonths(v);
                      }}
                      onBlur={() => {
                        const maxM = selectedQuoteLoan.max_tenure_months || 360;
                        setQuoteMonths(Math.min(maxM, Math.max(3, Math.round(Number(quoteMonths) || 12))));
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="quote-result-bar tabular-nums">
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('estMonthlyEmi')}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--navy-900)' }}>
                    {formatINR(quoteEmi.monthlyEmi)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('maxTicketLimit')}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Up to {formatINRCompact(selectedQuoteLoan.max_amount || 4000000)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <Link
                  to={`/loans/${quoteSlug}?amount=${safeQuoteAmount}&tenure=${safeQuoteMonths}`}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  {t('compareOffers')}
                </Link>
                <Link
                  to={`/apply/${quoteSlug}?amount=${safeQuoteAmount}&tenure=${safeQuoteMonths}`}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  {t('applyOnline')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Inline Application Status Tracker */}
      <section className="tracker-bar" aria-label="Application Tracker">
        <div className="container">
          <div className="tracker-bar-inner">
            <div>
              <strong style={{ fontSize: 14.5, color: 'var(--navy-900)', marginInlineEnd: 8 }}>{t('trackTitle')}:</strong>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Enter your tracking ID (example: <code>SAB-2026-1001</code>)
              </span>
            </div>
            <form onSubmit={handleTrackSubmit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: '1 1 320px', justifyContent: 'flex-end' }}>
              <input
                type="text"
                className="form-control"
                style={{ width: 'min(100%, 290px)' }}
                placeholder={t('trackPlaceholder')}
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={tracking}>
                <Search size={15} />
                <span>{tracking ? 'Checking...' : t('trackBtn')}</span>
              </button>
            </form>
          </div>

          {trackError && (
            <div className="alert-box error" style={{ marginTop: 12 }}>
              <span>{trackError}</span>
            </div>
          )}
          {trackResult && (
            <div className="alert-box info tabular-nums" style={{ marginTop: 12, justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div>
                <strong>{trackResult.application_number}</strong> · {trackResult.loan_name} ({trackResult.preferred_bank}) ·{' '}
                {formatINRCompact(trackResult.requested_amount)}
                {trackResult.admin_remarks && <div style={{ fontSize: 12.5, marginTop: 2 }}>{trackResult.admin_remarks}</div>}
              </div>
              <span className="tag-badge green" style={{ textTransform: 'uppercase' }}>
                {trackResult.status.replace('_', ' ')}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 13 Loan Programs Directory */}
      <section id="loan-options" className="section-block">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">{t('exploreLoansTitle')}</h2>
              <p className="section-subtitle">{t('exploreLoansSubtitle')}</p>
            </div>
            <Link to="/loans/personal-loan" className="btn btn-outline">
              <span>All Bank Comparison Tables</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {LOAN_CATEGORY_GROUPS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                className={`btn btn-sm ${loanFilter === grp.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setLoanFilter(grp.id)}
              >
                {grp.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="card-panel">Loading loan programs...</div>
          ) : (
            <div className="loan-directory-grid">
              {filteredLoans.map((loan) => (
                <article key={loan.slug} className={`loan-directory-item theme-${loan.theme_key}`}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      <div className="loan-icon-inline">
                        <LoanIcon slug={loan.slug} size={18} />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--navy-950)' }}>
                          {loan.name}
                        </h3>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {loan.visible_banks_count || 0} active partner offers
                        </span>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {loan.summary}
                    </p>
                  </div>

                  <div>
                    <div className="loan-meta-inline tabular-nums" style={{ marginBottom: 12 }}>
                      <span>
                        Rate: <strong style={{ color: 'var(--emerald-700)' }}>{loan.min_rate}% p.a.</strong>
                      </span>
                      <span>
                        Limit: <strong>{formatINRCompact(loan.max_amount)}</strong>
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ paddingInline: 6 }}
                        onClick={() => setSelectedLoan(loan)}
                      >
                        {t('documentsAndRules')}
                      </button>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/loans/${loan.slug}`} className="btn btn-outline btn-sm">
                          {t('compareBtn')}
                        </Link>
                        <Link to={`/apply/${loan.slug}`} className="btn btn-primary btn-sm">
                          {t('applyBtn')}
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Milestone Photography Showcase */}
      <section className="section-block" style={{ paddingBottom: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Designed For Real Financial Milestones</h2>
              <p className="section-subtitle">Dedicated credit teams and partner lender desks across housing, MSME growth, education, and secured liquidity.</p>
            </div>
          </div>
          <div className="showcase-photo-grid">
            {[
              {
                img: '/images/home-loan-family.jpg',
                alt: 'Indian couple holding keys in a new home',
                label: 'Home & Property Loans',
                rate: 'From 8.35% p.a.',
                desc: 'Compare RERA housing loans, balance transfers, and zero-foreclosure floating rate offers up to ₹10 Cr.',
                to: '/loans/home-loan',
                cta: 'Explore Home Loans',
              },
              {
                img: '/images/business-msme.jpg',
                alt: 'Indian entrepreneur managing a growing business',
                label: 'MSME & Business Credit',
                rate: 'From 11.50% p.a.',
                desc: 'Collateral-free GST term loans, machinery finance, and flexible working capital limits for growing enterprises.',
                to: '/loans/business-loan',
                cta: 'Explore Business Loans',
              },
              {
                img: '/images/gold-finance.jpg',
                alt: 'Traditional Indian gold ornaments appraised on velvet tray',
                label: 'Gold & Secured Liquidity',
                rate: 'From 8.70% p.a.',
                desc: 'Fast 30-minute appraisal with insured bank vault custody and transparent per-gram LTV limits.',
                to: '/loans/gold-loan',
                cta: 'Explore Gold Loans',
              },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="photo-card">
                <div className="photo-card-media">
                  <img src={item.img} alt={item.alt} loading="lazy" />
                </div>
                <div className="photo-card-body">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <strong style={{ fontSize: 16.5, color: 'var(--navy-950)' }}>{item.label}</strong>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--emerald-700)', whiteSpace: 'nowrap' }}>{item.rate}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item.desc}</p>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--cobalt-700)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span>{item.cta}</span>
                    <ArrowRight size={14} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Universal EMI Calculator */}
      <EmiCalculator />

      {/* Editorial Advantages & Eligibility Checkers */}
      <section className="section-block" style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div className="editorial-split">
            <div>
              <img
                src="/images/advisory-office.jpg"
                alt="SAB Loanss financial advisory desk in Mumbai"
                className="editorial-photo-frame"
                loading="lazy"
              />
              <h2 className="section-title">{t('advantagesTitle')}</h2>
              <p className="section-subtitle" style={{ marginBottom: 22 }}>
                Operated by Genius Softtech Pvt Ltd (GS &amp; AS Solutions) in Thane West to bring rate clarity,
                standard bank terms, and verified partner distribution under one platform.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-primary" onClick={() => setEligibilityMode('salaried')}>
                  <UserCheck size={16} />
                  <span>{t('salariedBtn')}</span>
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setEligibilityMode('self-employed')}>
                  <Building2 size={16} />
                  <span>{t('selfEmployedBtn')}</span>
                </button>
              </div>
            </div>

            <div className="ledger-list">
              {[
                {
                  num: '01',
                  title: 'Side-by-Side Bank Fee Transparency',
                  desc: 'Compare interest rate ranges, processing fees, tenure caps, and turnaround timelines before submitting documents.',
                },
                {
                  num: '02',
                  title: 'Product-Specific Digital Wizards',
                  desc: 'All 13 retail, MSME, Gold, and Agri forms collect exact lender-required fields upfront to cut back-and-forth delays.',
                },
                {
                  num: '03',
                  title: 'FOIR Eligibility & CSV Amortization',
                  desc: 'Verify monthly repayment capacity and export full month-by-month principal/interest schedules prior to applying.',
                },
                {
                  num: '04',
                  title: 'Verified Channel Partner Network',
                  desc: 'Approved DSAs track referral status live from submission to disbursal and coordinate directly with operations.',
                },
              ].map((row) => (
                <div key={row.num} className="ledger-row">
                  <span className="ledger-num">{row.num}</span>
                  <div>
                    <strong style={{ display: 'block', fontSize: 15.5, color: 'var(--navy-950)', marginBottom: 4 }}>
                      {row.title}
                    </strong>
                    <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{row.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Blog Insights */}
      {blogs.length > 0 && (
        <section className="section-block">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 className="section-title">Credit &amp; Borrowing Guides</h2>
                <p className="section-subtitle">Practical notes on CIBIL score improvement, MSME GST lending, and tax deductions.</p>
              </div>
              <Link to="/blog" className="btn btn-outline">
                <span>All Articles</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="showcase-photo-grid">
              {blogs.map((post) => (
                <Link key={post.slug} to={`/blog/${post.slug}`} className="photo-card">
                  <div className="photo-card-media">
                    <img src={getBlogCover(post)} alt={post.title} loading="lazy" />
                  </div>
                  <div className="photo-card-body">
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                        <strong style={{ color: 'var(--cobalt-700)' }}>{post.category}</strong>
                        <span>{post.read_time}</span>
                      </div>
                      <h3 style={{ margin: '0 0 8px', fontSize: 16.5, color: 'var(--navy-950)', lineHeight: 1.35 }}>{post.title}</h3>
                      <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>{post.excerpt}</p>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--cobalt-700)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>Read Article</span>
                      <ArrowRight size={14} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Loan Detail Modal */}
      <Modal
        open={Boolean(selectedLoan)}
        onClose={() => setSelectedLoan(null)}
        ariaLabel={selectedLoan?.name || 'Loan Program Details'}
      >
        {selectedLoan && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="loan-icon-inline" style={{ width: 42, height: 42 }}>
                  <LoanIcon slug={selectedLoan.slug} size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>{selectedLoan.name}</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                    {selectedLoan.min_rate}% – {selectedLoan.max_rate}% p.a. · Max {selectedLoan.max_tenure_months} Months
                  </p>
                </div>
              </div>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setSelectedLoan(null)}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', marginTop: 0 }}>{selectedLoan.summary}</p>

            <div className="form-grid" style={{ marginBottom: 18 }}>
              <div className="card-panel" style={{ padding: 16, background: 'var(--bg-canvas)' }}>
                <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 8 }}>Salaried Eligibility</strong>
                <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 13, color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                  {(selectedLoan.eligibility_salaried || []).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
              <div className="card-panel" style={{ padding: 16, background: 'var(--bg-canvas)' }}>
                <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 8 }}>Self-Employed Eligibility</strong>
                <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 13, color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                  {(selectedLoan.eligibility_self_employed || []).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card-panel" style={{ padding: 16, marginBottom: 18 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, marginBottom: 8 }}>
                <FileText size={16} color="var(--cobalt-700)" />
                <span>Required Documents</span>
              </strong>
              <div style={{ display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
                {(selectedLoan.documents || []).map((doc) => (
                  <div key={doc} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={15} color="#0f766e" />
                    <span>{doc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <Link to={`/loans/${selectedLoan.slug}`} className="btn btn-outline" onClick={() => setSelectedLoan(null)}>
                Compare Banks ({selectedLoan.visible_banks_count || 0})
              </Link>
              <Link to={`/apply/${selectedLoan.slug}`} className="btn btn-primary" onClick={() => setSelectedLoan(null)}>
                <span>Apply for {selectedLoan.name}</span>
                <ArrowRight size={15} className="rtl-flip" />
              </Link>
            </div>
          </>
        )}
      </Modal>

      {/* Salaried / Self-Employed Eligibility Modal */}
      {eligibilityMode && (
        <EligibilityModal mode={eligibilityMode} onClose={() => setEligibilityMode(null)} />
      )}
    </div>
  );
}
