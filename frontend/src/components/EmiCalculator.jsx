import React, { useMemo, useState } from 'react';
import { Calendar, Download, Printer, Table as TableIcon, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { computeEmiLocal, downloadEmiCsv, formatINR } from '../services/api';
import { Modal } from './Modal';

const PRESETS = [
  { label: 'Personal Loan', amount: 500000, rate: 10.75, months: 36 },
  { label: 'Home Loan', amount: 4500000, rate: 8.5, months: 240 },
  { label: 'Gold Loan', amount: 300000, rate: 9.25, months: 12 },
  { label: 'Business Loan', amount: 1500000, rate: 12.5, months: 48 },
  { label: 'Education Loan', amount: 1200000, rate: 9.5, months: 120 },
  { label: 'Vehicle Loan', amount: 900000, rate: 8.9, months: 60 },
];

export function EmiCalculator() {
  const { t } = useLanguage();
  const [principal, setPrincipal] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(10.5);
  const [tenureMonths, setTenureMonths] = useState(60);
  const [tenureMode, setTenureMode] = useState('years'); // 'years' | 'months'
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleTab, setScheduleTab] = useState('yearly');
  const [downloading, setDownloading] = useState(false);

  const result = useMemo(
    () => computeEmiLocal({ principal, annualRate, tenureMonths }),
    [principal, annualRate, tenureMonths]
  );

  // Donut chart geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const principalDash = (result.principalPct / 100) * circumference;

  const displayedYearly = result.yearlyBreakdown;
  const maxYearPay = Math.max(1, ...displayedYearly.map((y) => y.totalPaid));
  const totalYears = displayedYearly.length;

  const handleExportCsv = async () => {
    setDownloading(true);
    try {
      await downloadEmiCsv({ principal, annualRate, tenureMonths });
    } catch {
      // fallback local CSV if backend unavailable
      const header = 'Month,Year,Opening,EMI,Principal,Interest,Closing\n';
      const rows = result.schedule
        .map((r) => `${r.month},${r.year},${r.openingBalance},${r.emi},${r.principalComponent},${r.interestComponent},${r.closingBalance}`)
        .join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'emi-schedule.csv';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section id="emi-calculator-section" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t('emiTitle')}</h2>
            <p className="section-subtitle">{t('emiSubtitle')}</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setPrincipal(p.amount);
                  setAnnualRate(p.rate);
                  setTenureMonths(p.months);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="emi-shell">
          <div>
            {/* Principal */}
            <div className="emi-field">
              <div className="emi-field-header">
                <label htmlFor="emi-principal" className="form-label">{t('principalLabel')}</label>
                <input
                  id="emi-principal"
                  type="number"
                  min={25000}
                  max={50000000}
                  step={25000}
                  value={principal}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') return setPrincipal('');
                    const v = Number(raw);
                    if (Number.isFinite(v)) setPrincipal(v);
                  }}
                  onBlur={() => {
                    const clamped = Math.min(50000000, Math.max(25000, Number(principal) || 25000));
                    setPrincipal(clamped);
                  }}
                  className="emi-number-input tabular-nums"
                />
              </div>
              <input
                type="range"
                aria-label="Principal slider"
                min={25000}
                max={50000000}
                step={25000}
                value={Math.min(50000000, Math.max(25000, Number(principal) || 25000))}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="emi-range"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                <span>₹25K</span>
                <span>₹1 Cr</span>
                <span>₹2.5 Cr</span>
                <span>₹5 Cr</span>
              </div>
            </div>

            {/* Interest Rate */}
            <div className="emi-field">
              <div className="emi-field-header">
                <label htmlFor="emi-rate" className="form-label">{t('rateLabel')}</label>
                <input
                  id="emi-rate"
                  type="number"
                  min={0}
                  max={30}
                  step={0.1}
                  value={annualRate}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') return setAnnualRate('');
                    const v = Number(raw);
                    if (Number.isFinite(v)) setAnnualRate(v);
                  }}
                  onBlur={() => {
                    const clamped = Math.min(30, Math.max(0, Number(annualRate) || 0));
                    setAnnualRate(clamped);
                  }}
                  className="emi-number-input tabular-nums"
                />
              </div>
              <input
                type="range"
                aria-label="Interest rate slider"
                min={0}
                max={30}
                step={0.1}
                value={Math.min(30, Math.max(0, Number(annualRate) || 0))}
                onChange={(e) => setAnnualRate(Number(e.target.value))}
                className="emi-range"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                <span>0%</span>
                <span>10%</span>
                <span>20%</span>
                <span>30%</span>
              </div>
            </div>

            {/* Tenure */}
            <div className="emi-field" style={{ marginBottom: 10 }}>
              <div className="emi-field-header">
                <label htmlFor="emi-tenure" className="form-label">{t('tenureLabel')}</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    id="emi-tenure"
                    type="number"
                    min={tenureMode === 'years' ? 1 : 3}
                    max={tenureMode === 'years' ? 30 : 360}
                    value={tenureMode === 'years' ? Math.max(1, Math.round(tenureMonths / 12)) : tenureMonths}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 1;
                      setTenureMonths(tenureMode === 'years' ? Math.min(360, val * 12) : Math.min(360, Math.max(1, val)));
                    }}
                    className="emi-number-input tabular-nums"
                    style={{ width: 95 }}
                  />
                  <div style={{ display: 'inline-flex', border: '1px solid var(--border-strong)', borderRadius: 8, overflow: 'hidden' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${tenureMode === 'years' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ borderRadius: 0 }}
                      onClick={() => setTenureMode('years')}
                    >
                      Yrs
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${tenureMode === 'months' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ borderRadius: 0 }}
                      onClick={() => setTenureMode('months')}
                    >
                      Mos
                    </button>
                  </div>
                </div>
              </div>
              <input
                type="range"
                aria-label="Tenure slider"
                min={6}
                max={360}
                step={6}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(Number(e.target.value))}
                className="emi-range"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                <span>6 Mos</span>
                <span>5 Yrs (60m)</span>
                <span>15 Yrs</span>
                <span>30 Yrs</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 22 }}>
              <button type="button" className="btn btn-primary" onClick={() => setScheduleOpen(true)}>
                <TableIcon size={16} />
                <span>{t('viewSchedule')}</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={handleExportCsv} disabled={downloading}>
                <Download size={16} />
                <span>{downloading ? 'Preparing...' : t('exportCsv')}</span>
              </button>
            </div>
          </div>

          {/* Right Summary & Charts */}
          <div className="emi-summary-card">
            <div>
              <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 4 }}>{t('monthlyEmi')}</div>
              <div className="emi-big-number tabular-nums">{formatINR(result.monthlyEmi)}</div>
              <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 4 }}>
                For {result.tenureMonths} months @ {result.annualRate}% p.a.
              </div>
            </div>

            {/* Donut + Yearly Bar Chart */}
            <div className="chart-card emi-chart-grid">
              <svg viewBox="0 0 140 140" width="136" height="136" aria-label="Principal vs Interest chart">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="14" />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="14"
                  strokeDasharray={`${principalDash} ${circumference}`}
                  transform="rotate(-90 70 70)"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="14"
                  strokeDasharray={`${circumference - principalDash} ${circumference}`}
                  strokeDashoffset={-principalDash}
                  transform="rotate(-90 70 70)"
                />
                <text x="70" y="67" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
                  {result.principalPct}%
                </text>
                <text x="70" y="84" textAnchor="middle" fill="#cbd5e1" fontSize="10">
                  Principal
                </text>
              </svg>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>
                  Yearly Outflow Trend ({totalYears} {totalYears === 1 ? 'Yr' : 'Yrs'})
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: totalYears > 18 ? 2 : 5, height: 84, minWidth: 0 }}>
                  {displayedYearly.map((yr) => {
                    const pH = Math.max(4, Math.round((yr.principalPaid / maxYearPay) * 66));
                    const iH = Math.max(yr.interestPaid > 0 ? 2 : 0, Math.round((yr.interestPaid / maxYearPay) * 66));
                    const showTick =
                      totalYears <= 14 || yr.year === 1 || yr.year === totalYears || yr.year % 5 === 0;
                    return (
                      <div
                        key={yr.year}
                        style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
                        title={`Year ${yr.year}: Principal ${formatINR(yr.principalPaid)}, Interest ${formatINR(yr.interestPaid)}`}
                      >
                        <div style={{ width: '100%', maxWidth: 14, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                          {iH > 0 && <div style={{ height: iH, background: '#f59e0b', borderRadius: '3px 3px 0 0' }} />}
                          <div style={{ height: pH, background: '#3b82f6', borderRadius: iH > 0 ? '0 0 3px 3px' : 3 }} />
                        </div>
                        <span style={{ fontSize: 9, color: '#94a3b8', whiteSpace: 'nowrap', minHeight: 12 }}>
                          {showTick ? `Y${yr.year}` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 14, fontSize: 11.5, marginTop: 8, color: '#cbd5e1' }}>
                  <span><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, background: '#3b82f6', marginInlineEnd: 5 }} />Principal</span>
                  <span><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, background: '#f59e0b', marginInlineEnd: 5 }} />Interest</span>
                </div>
              </div>
            </div>

            <div className="emi-breakdown-grid tabular-nums">
              <div>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Principal</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{formatINR(result.principal)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{t('totalInterest')}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fbbf24' }}>{formatINR(result.totalInterest)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{t('totalPayable')}</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{formatINR(result.totalPayment)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Amortization Schedule Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        ariaLabel="Amortization Schedule"
        maxWidth="920px"
      >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>
                  Repayment Amortization Schedule
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Principal {formatINR(result.principal)} · {result.annualRate}% p.a. · {result.tenureMonths} Months · Monthly EMI {formatINR(result.monthlyEmi)}
                </p>
              </div>
              <button type="button" className="btn btn-ghost no-print" aria-label="Close modal" onClick={() => setScheduleOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${scheduleTab === 'yearly' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setScheduleTab('yearly')}
                >
                  <Calendar size={14} />
                  <span>Year-by-Year</span>
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${scheduleTab === 'monthly' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setScheduleTab('monthly')}
                >
                  <TableIcon size={14} />
                  <span>Month-by-Month ({result.schedule.length})</span>
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
                  <Download size={14} />
                  <span>{t('exportCsv')}</span>
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} />
                  <span>{t('printSchedule')}</span>
                </button>
              </div>
            </div>

            <div className="table-wrap" style={{ maxHeight: 440, overflowY: 'auto' }}>
              <table className="data-table tabular-nums">
                <thead>
                  {scheduleTab === 'yearly' ? (
                    <tr>
                      <th>Year</th>
                      <th>Principal Paid</th>
                      <th>Interest Paid</th>
                      <th>Total Paid</th>
                      <th>Closing Balance</th>
                    </tr>
                  ) : (
                    <tr>
                      <th>Month</th>
                      <th>Opening Balance</th>
                      <th>EMI</th>
                      <th>Principal</th>
                      <th>Interest</th>
                      <th>Closing Balance</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {scheduleTab === 'yearly'
                    ? result.yearlyBreakdown.map((row) => (
                        <tr key={row.year}>
                          <td><strong>Year {row.year}</strong></td>
                          <td>{formatINR(row.principalPaid)}</td>
                          <td>{formatINR(row.interestPaid)}</td>
                          <td>{formatINR(row.totalPaid)}</td>
                          <td>{formatINR(row.closingBalance)}</td>
                        </tr>
                      ))
                    : result.schedule.map((row) => (
                        <tr key={row.month}>
                          <td><strong>Month {row.month}</strong></td>
                          <td>{formatINR(row.openingBalance)}</td>
                          <td>{formatINR(row.emi)}</td>
                          <td>{formatINR(row.principalComponent)}</td>
                          <td>{formatINR(row.interestComponent)}</td>
                          <td>{formatINR(row.closingBalance)}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
      </Modal>
    </section>
  );
}
