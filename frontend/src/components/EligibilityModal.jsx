import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, UserCheck, X } from 'lucide-react';
import { formatINR } from '../services/api';
import { Modal } from './Modal';

export function EligibilityModal({ mode, onClose }) {
  const [income, setIncome] = useState(mode === 'salaried' ? 65000 : 120000);
  const [existingEmi, setExistingEmi] = useState(8000);
  const [age, setAge] = useState(30);
  const [tenureYears, setTenureYears] = useState(5);

  useEffect(() => {
    if (mode === 'salaried') {
      setIncome(65000);
    } else if (mode === 'self-employed') {
      setIncome(120000);
    }
  }, [mode]);

  const estimate = useMemo(() => {
    const foirRatio = mode === 'salaried' ? 0.55 : 0.6;
    const netSurplus = Math.max(0, income * foirRatio - existingEmi);
    const r = (mode === 'salaried' ? 10.5 : 12.0) / 12 / 100;
    const n = tenureYears * 12;
    const maxLoan = netSurplus > 0 ? Math.round((netSurplus * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n))) : 0;
    const eligible = age >= 21 && age <= (mode === 'salaried' ? 58 : 65) && maxLoan >= 50000;
    return { netSurplus: Math.round(netSurplus), maxLoan, eligible };
  }, [income, existingEmi, age, tenureYears, mode]);

  if (!mode) return null;

  const isSalaried = mode === 'salaried';

  return (
    <Modal open={Boolean(mode)} onClose={onClose} ariaLabel="Eligibility Checker">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="loan-icon-inline" style={{ width: 40, height: 40 }}>
            {isSalaried ? <UserCheck size={20} /> : <Briefcase size={20} />}
          </div>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>
              {isSalaried ? 'Salaried Borrower Eligibility' : 'Self-Employed & Business Eligibility'}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              RBI FOIR-calibrated instant loan limit check
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="form-grid" style={{ marginBottom: 20 }}>
        <div className="form-group">
          <label htmlFor="elig-income" className="form-label">{isSalaried ? 'Net Monthly Salary (₹)' : 'Avg Monthly Net Income / ITR ÷ 12 (₹)'}</label>
          <input id="elig-income" type="number" min={0} className="form-control tabular-nums" value={income} onChange={(e) => setIncome(Math.max(0, Number(e.target.value)))} />
        </div>
        <div className="form-group">
          <label htmlFor="elig-existing-emi" className="form-label">Existing Monthly EMIs (₹)</label>
          <input id="elig-existing-emi" type="number" min={0} className="form-control tabular-nums" value={existingEmi} onChange={(e) => setExistingEmi(Math.max(0, Number(e.target.value)))} />
        </div>
        <div className="form-group">
          <label htmlFor="elig-age" className="form-label">Applicant Age (Years)</label>
          <input id="elig-age" type="number" min={18} max={75} className="form-control tabular-nums" value={age} onChange={(e) => setAge(Number(e.target.value))} />
        </div>
        <div className="form-group">
          <label htmlFor="elig-tenure" className="form-label">Preferred Tenure (Years)</label>
          <input id="elig-tenure" type="number" min={1} max={30} className="form-control tabular-nums" value={tenureYears} onChange={(e) => setTenureYears(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} />
        </div>
      </div>

      <div className="card-panel" style={{ background: 'var(--navy-900)', color: '#ffffff', marginBottom: 18 }}>
        <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>Estimated Pre-Qualified Loan Eligibility</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, color: 'var(--amber-500)', margin: '4px 0' }} className="tabular-nums">
          {formatINR(estimate.maxLoan)}
        </div>
        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          Max Affordable Monthly EMI Capacity: <strong>{formatINR(estimate.netSurplus)}</strong> ·{' '}
          {estimate.eligible ? 'Profile meets standard underwriting threshold.' : 'Consider adding a co-applicant or extending tenure.'}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>Key Checklist</strong>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {(isSalaried
            ? [
                'Age 21 to 58 years at loan application',
                'Minimum ₹20,000 net salary credited to bank',
                'Latest 3 salary slips, PAN, Aadhaar & 6-month bank statement',
              ]
            : [
                'Age 23 to 65 years with 2+ years business vintage',
                '2 years ITR with computation & GST registration (if applicable)',
                'Clean 12-month current/savings banking statement',
              ]
          ).map((item) => (
            <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={15} color="#059669" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
        <Link
          to={isSalaried ? '/apply/personal-loan' : '/apply/business-loan'}
          className="btn btn-primary"
          onClick={onClose}
        >
          Proceed to Application
        </Link>
      </div>
    </Modal>
  );
}
