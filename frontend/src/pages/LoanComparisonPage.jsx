import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Search, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest, computeEmiLocal, formatINR, formatINRCompact } from '../services/api';
import { getLoanMedia } from '../services/media';
import { LoanIcon } from '../components/LoanIcon';
import { Modal } from '../components/Modal';

export function LoanComparisonPage() {
  const { slug = 'personal-loan' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const initialAmt = Math.max(10000, Number(searchParams.get('amount')) || (slug === 'home-loan' ? 3500000 : 500000));
  const initialTenure = Math.max(3, Number(searchParams.get('tenure')) || (slug === 'home-loan' ? 240 : 36));

  const [allLoans, setAllLoans] = useState([]);
  const [loan, setLoan] = useState(null);
  const [banks, setBanks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('rate_asc');
  const [page, setPage] = useState(1);
  const [quoteAmount, setQuoteAmount] = useState(initialAmt);
  const [quoteTenure, setQuoteTenure] = useState(initialTenure);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedBank, setSelectedBank] = useState(null);

  useEffect(() => {
    apiRequest('/api/public/loans')
      .then((res) => setAllLoans(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [slug, search, sort]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setLoan(null);
    const qs = new URLSearchParams({ search, sort, page: String(page), limit: '10' });
    apiRequest(`/api/public/loans/${encodeURIComponent(slug)}?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        const l = res.data.loan;
        setLoan(l);
        setBanks(res.data.banks);
        setPagination(res.data.pagination);
        if (!searchParams.get('amount')) {
          const fallbackAmt = slug === 'home-loan' ? 3500000 : slug === 'gold-loan' ? 300000 : 500000;
          setQuoteAmount(Math.min(l.max_amount, Math.max(l.min_amount, fallbackAmt)));
        }
        if (!searchParams.get('tenure')) {
          const fallbackTenure = slug === 'home-loan' ? 240 : slug === 'gold-loan' ? 12 : 36;
          setQuoteTenure(Math.min(l.max_tenure_months, Math.max(3, fallbackTenure)));
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, search, sort, page]);

  const themeBannerStyle =
    slug === 'gold-loan'
      ? { borderTop: '3px solid #d97706' }
      : slug === 'agriculture-loan'
        ? { borderTop: '3px solid #0f766e' }
        : { borderTop: '3px solid var(--cobalt-600)' };

  const safeAmt = Math.max(10000, Number(quoteAmount) || 500000);
  const safeTenure = Math.max(3, Number(quoteTenure) || 36);
  const applyQuery = `amount=${safeAmt}&tenure=${safeTenure}`;

  if (!loading && (error || !loan)) {
    return (
      <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
        <div className="card-panel" style={{ textAlign: 'center', padding: 40, maxWidth: 640, marginInline: 'auto' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 10px' }}>Loan Program Not Found</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px' }}>
            {error || `The requested loan category "${slug}" does not exist or is currently inactive.`}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/loans/personal-loan" className="btn btn-primary">Browse Personal Loans</Link>
            <Link to="/" className="btn btn-outline">{t('backToHome')}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 56 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <Link to="/" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} className="rtl-flip" />
          <span>{t('backToHome')}</span>
        </Link>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Showing live visible bank offers · Controlled by Content Admin
        </span>
      </div>

      {/* Category Switcher Pills */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, marginBottom: 16 }}>
        {allLoans.map((item) => (
          <button
            key={item.slug}
            type="button"
            className={`btn btn-sm ${item.slug === slug ? 'btn-primary' : 'btn-outline'}`}
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => navigate(`/loans/${item.slug}`)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <>
          <div className="card-panel" style={{ ...themeBannerStyle, marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <img
                  src={getLoanMedia(slug).src}
                  alt={getLoanMedia(slug).alt}
                  className="comparison-thumb"
                />
                <div className="loan-icon-inline" style={{ width: 46, height: 46 }}>
                  <LoanIcon slug={slug} size={26} />
                </div>
                <div>
                  <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 3vw, 34px)' }}>
                    {loan?.name || 'Loan'} — {t('bankComparisonTitle')}
                  </h1>
                  <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', maxWidth: '64ch' }}>
                    {loan?.summary}
                  </p>
                </div>
              </div>
              <Link to={`/apply/${slug}?${applyQuery}`} className="btn btn-primary btn-lg">
                <span>{t('applyNow')}</span>
                <ArrowRight size={16} className="rtl-flip" />
              </Link>
            </div>
          </div>

          {/* Search, Sample Loan Amount & Sort Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
              <Search size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="search"
                className="form-control"
                style={{ paddingInlineStart: 36 }}
                placeholder="Search bank or special offer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label htmlFor="compare-amt" className="form-label" style={{ margin: 0 }}>EMI For (₹):</label>
              <input
                id="compare-amt"
                type="number"
                min={10000}
                step={25000}
                className="form-control tabular-nums"
                style={{ width: 135 }}
                value={quoteAmount}
                onChange={(e) => setQuoteAmount(e.target.value === '' ? '' : Number(e.target.value))}
                onBlur={() => setQuoteAmount(safeAmt)}
              />
              <label htmlFor="sort-banks" className="form-label" style={{ margin: 0 }}>Sort by:</label>
              <select
                id="sort-banks"
                className="form-control"
                style={{ width: 'auto' }}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="rate_asc">Lowest Interest Rate</option>
                <option value="rating_desc">Highest Partner Rating</option>
                <option value="tenure_desc">Longest Repayment Tenure</option>
                <option value="rate_desc">Highest Interest Rate</option>
              </select>
            </div>
          </div>

          {/* Bank Comparison Table */}
          {loading ? (
            <div className="card-panel">Loading partner bank rates...</div>
          ) : banks.length === 0 ? (
            <div className="card-panel" style={{ textAlign: 'center', padding: 40 }}>
              <p style={{ margin: 0, fontWeight: 600 }}>No matching visible bank offers found for this category.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table comparison-table tabular-nums">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Bank / Lender</th>
                    <th>Interest Rate (p.a.)</th>
                    <th>Est. EMI ({safeTenure}m)</th>
                    <th>Processing Fee</th>
                    <th>Max Tenure</th>
                    <th>Loan Range</th>
                    <th>Turnaround</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {banks.map((b, idx) => {
                    const bankEmi = computeEmiLocal({
                      principal: safeAmt,
                      annualRate: b.interest_rate_min,
                      tenureMonths: safeTenure,
                    }).monthlyEmi;
                    return (
                    <tr key={b.id}>
                      <td>{(pagination.page - 1) * 10 + idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              background: b.logo_color || '#1e40af',
                              color: '#fff',
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: 10.5,
                              fontWeight: 800,
                              flexShrink: 0,
                            }}
                          >
                            {b.bank_code}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700 }}>{b.bank_name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Star size={12} fill="#f59e0b" color="#f59e0b" />
                              <span>{b.rating}</span>
                              <span>·</span>
                              <span>{b.special_offers}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--emerald-700)' }}>
                          {b.interest_rate_min}% – {b.interest_rate_max}%
                        </strong>
                      </td>
                      <td><strong>{formatINR(bankEmi)}</strong></td>
                      <td>{b.processing_fee}</td>
                      <td>Up to {b.max_tenure_years} Yrs</td>
                      <td>
                        {formatINRCompact(b.min_loan_amount)} – {formatINRCompact(b.max_loan_amount)}
                      </td>
                      <td>{b.approval_time}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedBank(b)}>
                            More
                          </button>
                          <Link
                            to={`/apply/${slug}?bank=${encodeURIComponent(b.bank_name)}&${applyQuery}`}
                            className="btn btn-primary btn-sm"
                          >
                            {t('applyBtn')}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 18 }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${p === pagination.page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>

      {/* Bank Detail Modal */}
      <Modal
        open={Boolean(selectedBank)}
        onClose={() => setSelectedBank(null)}
        ariaLabel={selectedBank?.bank_name || 'Bank Offer Details'}
      >
        {selectedBank && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>{selectedBank.bank_name}</h3>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setSelectedBank(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div className="card-panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Interest Rate Range</div>
                <strong style={{ fontSize: 18 }}>{selectedBank.interest_rate_min}% – {selectedBank.interest_rate_max}% p.a.</strong>
              </div>
              <div className="card-panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Processing Fee</div>
                <strong style={{ fontSize: 18 }}>{selectedBank.processing_fee}</strong>
              </div>
              <div className="card-panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Approval SLA</div>
                <strong style={{ fontSize: 16 }}>{selectedBank.approval_time}</strong>
              </div>
              <div className="card-panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Special Partner Privilege</div>
                <strong style={{ fontSize: 15 }}>{selectedBank.special_offers}</strong>
              </div>
            </div>

            {loan?.documents && (
              <div style={{ marginBottom: 18 }}>
                <strong style={{ fontSize: 13.5, display: 'block', marginBottom: 6 }}>Required Documents</strong>
                <div style={{ display: 'grid', gap: 6, fontSize: 13.5 }}>
                  {loan.documents.map((d) => (
                    <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={15} color="#059669" />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedBank(null)}>Close</button>
              <Link
                to={`/apply/${slug}?bank=${encodeURIComponent(selectedBank.bank_name)}&${applyQuery}`}
                className="btn btn-primary"
                onClick={() => setSelectedBank(null)}
              >
                Apply with {selectedBank.bank_name}
              </Link>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
