import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, computeEmiLocal, formatINR } from '../services/api';
import { LoanIcon } from '../components/LoanIcon';

const PRODUCT_SPECIFIC_FIELDS = {
  'personal-loan': [
    { name: 'employerName', label: 'Employer / Company Name *', placeholder: 'e.g. Tata Consultancy Services', required: true },
    { name: 'salaryBank', label: 'Primary Salary Bank', placeholder: 'e.g. HDFC Bank' },
  ],
  'business-loan': [
    { name: 'gstNumber', label: 'GSTIN Number', placeholder: 'e.g. 27AABPM4321D1Z5' },
    { name: 'annualTurnover', label: 'Annual Turnover (₹) *', type: 'number', placeholder: 'e.g. 5000000', required: true },
    { name: 'businessVintageYears', label: 'Business Vintage (Years)', type: 'number', placeholder: 'e.g. 3' },
  ],
  'home-loan': [
    { name: 'propertyCity', label: 'Property City / Locality *', placeholder: 'e.g. Thane West, Maharashtra', required: true },
    { name: 'propertyValue', label: 'Estimated Property Market Value (₹)', type: 'number', placeholder: 'e.g. 6500000' },
    { name: 'builderType', label: 'Property Category', options: ['RERA Registered New Flat', 'Resale Flat', 'Plot + Construction', 'Balance Transfer'] },
  ],
  'education-loan': [
    { name: 'university', label: 'University / Institute Name *', placeholder: 'e.g. IIT Bombay / TU Munich', required: true },
    { name: 'country', label: 'Study Country', placeholder: 'e.g. India / Germany / USA' },
    { name: 'courseName', label: 'Degree / Course', placeholder: 'e.g. MBA / MS Computer Science' },
  ],
  'vehicle-loan': [
    { name: 'vehicleMakeModel', label: 'Vehicle Make & Model *', placeholder: 'e.g. Tata Nexon EV / Hyundai Creta', required: true },
    { name: 'vehicleCategory', label: 'Vehicle Type', options: ['New Passenger Car', 'Electric Vehicle (EV)', 'Pre-Owned Car', 'Commercial / Fleet'] },
  ],
  'credit-card': [
    { name: 'cardPreference', label: 'Preferred Rewards Tier *', options: ['Cashback Everyday', 'Travel & Lounge', 'Lifetime Free Digital', 'Business Spend Card'], required: true },
    { name: 'existingCardLimit', label: 'Existing Card Limit (if any, ₹)', type: 'number', placeholder: 'e.g. 150000' },
  ],
  'top-up-loan': [
    { name: 'existingLender', label: 'Current Loan Bank / NBFC *', placeholder: 'e.g. SBI Home Loan', required: true },
    { name: 'outstandingBalance', label: 'Current Principal Outstanding (₹)', type: 'number', placeholder: 'e.g. 2200000' },
  ],
  'loan-against-share': [
    { name: 'depository', label: 'Demat Depository *', options: ['CDSL', 'NSDL'], required: true },
    { name: 'portfolioValue', label: 'Total Pledged Shares / MF Value (₹)', type: 'number', placeholder: 'e.g. 1500000' },
  ],
  'group-finance': [
    { name: 'groupName', label: 'SHG / JLG Collective Name *', placeholder: 'e.g. Mahila Pragati JLG', required: true },
    { name: 'memberCount', label: 'Active Group Members', type: 'number', placeholder: 'e.g. 8' },
  ],
  'construction-finance': [
    { name: 'projectLocation', label: 'Project Site City / Survey No. *', placeholder: 'e.g. Ghodbunder Road, Thane', required: true },
    { name: 'totalProjectCost', label: 'Total Project Cost (₹)', type: 'number', placeholder: 'e.g. 35000000' },
  ],
  'instant-loan': [
    { name: 'aadhaarLinked', label: 'Aadhaar-Mobile OTP Ready? *', options: ['Yes — Instant Video KYC', 'Need Assisted Callback'], required: true },
    { name: 'disbursalUrgency', label: 'Disbursal Timeline', options: ['Within 1 Hour', 'Today', 'This Week'] },
  ],
  'gold-loan': [
    { name: 'goldWeightGrams', label: 'Approximate Gold Weight (Grams) *', type: 'number', placeholder: 'e.g. 120', required: true },
    { name: 'purityKarat', label: 'Jewellery Purity', options: ['22K Standard Hallmark', '24K Coins/Bars', '20K Ornament', '18K Ornament'] },
  ],
  'agriculture-loan': [
    { name: 'landAcreage', label: 'Cultivated Land Area (Acres) *', type: 'number', placeholder: 'e.g. 4.5', required: true },
    { name: 'cropOrPurpose', label: 'Primary Agri Purpose', options: ['Kharif / Rabi Crop Input (KCC)', 'Tractor & Harvester', 'Dairy / Poultry Expansion', 'Drip Irrigation / Solar Pump'] },
  ],
};

export function LoanApplicationWizard() {
  const { slug = 'personal-loan' } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [loan, setLoan] = useState(null);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    preferredBank: searchParams.get('bank') || 'Best Matched Lender',
    requestedAmount: 500000,
    tenureMonths: 36,
    purpose: '',
    applicantName: user?.name || '',
    applicantEmail: user?.email || '',
    applicantPhone: user?.phone || '',
    panNumber: user?.pan_number || '',
    employmentType: user?.employment_type && user.employment_type !== 'Admin' ? user.employment_type : 'Salaried',
    monthlyIncome: user?.monthly_income || 55000,
    consentAccepted: false,
    formDetails: {},
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        applicantName: prev.applicantName || user.name || '',
        applicantEmail: prev.applicantEmail || user.email || '',
        applicantPhone: prev.applicantPhone || user.phone || '',
        panNumber: prev.panNumber || user.pan_number || '',
        monthlyIncome: prev.monthlyIncome || user.monthly_income || 55000,
      }));
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setLoan(null);
    setReceipt(null);
    setStep(1);
    const paramBank = searchParams.get('bank');
    const paramAmount = Number(searchParams.get('amount'));
    const paramTenure = Number(searchParams.get('tenure'));

    apiRequest(`/api/public/loans/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        const l = res.data.loan;
        setLoan(l);
        setBanks(res.data.banks || []);
        const minAmt = l.min_amount || 10000;
        const maxAmt = l.max_amount || 50000000;
        const maxTen = l.max_tenure_months || 360;
        const seedAmt = Number.isFinite(paramAmount) && paramAmount > 0 ? paramAmount : slug === 'home-loan' ? 3500000 : 500000;
        const seedTenure = Number.isFinite(paramTenure) && paramTenure > 0 ? paramTenure : slug === 'home-loan' ? 240 : 36;
        setForm((prev) => ({
          ...prev,
          preferredBank: paramBank || res.data.banks?.[0]?.bank_name || 'Best Matched Lender',
          requestedAmount: Math.max(minAmt, Math.min(maxAmt, seedAmt)),
          tenureMonths: Math.max(3, Math.min(maxTen, Math.round(seedTenure))),
        }));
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
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeRate = useMemo(() => {
    const matched = banks.find((b) => b.bank_name === form.preferredBank);
    return matched ? matched.interest_rate_min : loan?.min_rate || 10.5;
  }, [banks, form.preferredBank, loan?.min_rate]);

  const emiPreview = useMemo(() => {
    return computeEmiLocal({
      principal: form.requestedAmount,
      annualRate: activeRate,
      tenureMonths: form.tenureMonths,
    });
  }, [form.requestedAmount, form.tenureMonths, activeRate]);

  const specificFields = PRODUCT_SPECIFIC_FIELDS[slug] || PRODUCT_SPECIFIC_FIELDS['personal-loan'];

  const handleSpecificChange = (fieldName, value) => {
    setForm((prev) => ({
      ...prev,
      formDetails: { ...prev.formDetails, [fieldName]: value },
    }));
  };

  const validateStep1 = () => {
    const amt = Number(form.requestedAmount);
    const ten = Number(form.tenureMonths);
    const minAmt = Number(loan?.min_amount || 5000);
    const maxAmt = Number(loan?.max_amount || 500000000);
    const maxTen = Number(loan?.max_tenure_months || 360);

    if (!Number.isFinite(amt) || amt < minAmt || amt > maxAmt) {
      setError(`Requested amount must be between ${formatINR(minAmt)} and ${formatINR(maxAmt)} for ${loan?.name || 'this loan'}.`);
      return false;
    }
    if (!Number.isFinite(ten) || ten < 3 || ten > maxTen) {
      setError(`Repayment tenure must be between 3 and ${maxTen} months.`);
      return false;
    }
    for (const sf of specificFields) {
      if (sf.required && !String(form.formDetails[sf.name] || '').trim()) {
        setError(`Please fill in "${sf.label.replace(' *', '')}" to continue.`);
        return false;
      }
    }
    setError('');
    return true;
  };

  const validateStep2 = () => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.applicantEmail.trim());
    const phoneDigits = form.applicantPhone.replace(/\D/g, '');
    if (!form.applicantName.trim() || !emailOk || phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError('Please enter your full name, a valid email address (e.g. name@domain.com), and 10+ digit mobile number.');
      return false;
    }
    if (form.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber.trim().toUpperCase())) {
      setError('PAN number format is invalid (expected format: ABCDE1234F).');
      return false;
    }
    if (Number(form.monthlyIncome) < 0 || !Number.isFinite(Number(form.monthlyIncome))) {
      setError('Please enter a valid non-negative monthly income.');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.consentAccepted) {
      setError('Please accept the RBI credit verification & terms consent checkbox.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const resp = await apiRequest('/api/applications', {
        method: 'POST',
        body: {
          loanSlug: slug,
          preferredBank: form.preferredBank,
          requestedAmount: Number(form.requestedAmount),
          tenureMonths: Number(form.tenureMonths),
          purpose: form.purpose || `${loan?.name || 'Loan'} Application`,
          applicantName: form.applicantName,
          applicantEmail: form.applicantEmail,
          applicantPhone: form.applicantPhone,
          panNumber: form.panNumber.toUpperCase(),
          employmentType: form.employmentType,
          monthlyIncome: Number(form.monthlyIncome),
          formDetails: form.formDetails,
        },
      });
      setReceipt(resp.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container wizard-container">
        <div className="card-panel">Loading {slug} application wizard...</div>
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="container wizard-container">
        <div className="card-panel" style={{ textAlign: 'center', padding: 40 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 10px' }}>Loan Program Not Found</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px' }}>
            {error || `The loan program "${slug}" was not found or is currently unavailable.`}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/apply/personal-loan" className="btn btn-primary">Apply for Personal Loan</Link>
            <Link to="/loans/personal-loan" className="btn btn-outline">Compare All Loans</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container wizard-container">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Link to={`/loans/${slug}`} className="btn btn-outline btn-sm">
          <ArrowLeft size={15} className="rtl-flip" />
          <span>Compare {loan.name} Banks</span>
        </Link>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Starting from <strong>{activeRate}% p.a.</strong>
        </span>
      </div>

      {receipt ? (
        <div className="card-panel" style={{ textAlign: 'center', padding: 36 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--emerald-100)', color: 'var(--emerald-700)', display: 'grid', placeItems: 'center', margin: '0 auto 16px' }}>
            <CheckCircle2 size={34} />
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 8px' }}>
            Application Submitted Successfully!
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0 0 22px' }}>
            Keep your tracking ID below to monitor real-time underwriting status.
          </p>

          <div className="card-panel" style={{ background: 'var(--bg-canvas)', textAlign: 'start', maxWidth: 520, margin: '0 auto 24px' }}>
            <div style={{ display: 'grid', gap: 10, fontSize: 14 }} className="tabular-nums">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Tracking ID</span>
                <strong className="font-mono" style={{ color: 'var(--cobalt-700)' }}>{receipt.application_number}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Loan Program</span>
                <strong>{receipt.loan_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Preferred Lender</span>
                <strong>{receipt.preferred_bank}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Requested Amount</span>
                <strong>{formatINR(receipt.requested_amount)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Estimated Monthly EMI</span>
                <strong>{formatINR(receipt.estimated_emi)} / mo</strong>
              </div>
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={16} />
              <span>Print Receipt</span>
            </button>
            {user?.role === 'customer' ? (
              <Link to="/dashboard" className="btn btn-primary">View in My Dashboard</Link>
            ) : (
              <Link to="/" className="btn btn-primary">Return Home</Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="card-panel" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="loan-icon-inline" style={{ width: 42, height: 42 }}>
                <LoanIcon slug={slug} size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 24 }}>{loan?.name || 'Loan'} Application</h1>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                  Complete 3 quick steps · Instant tracking ID generated
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'end' }} className="tabular-nums">
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Indicative EMI</div>
              <strong style={{ fontSize: 18, color: 'var(--navy-900)' }}>{formatINR(emiPreview.monthlyEmi)} / mo</strong>
            </div>
          </div>

          <div className="stepper">
            {[
              { id: 1, title: 'Loan & Asset Details' },
              { id: 2, title: 'KYC & Income Profile' },
              { id: 3, title: 'Review & Consent' },
            ].map((s) => (
              <div key={s.id} className={`step-pill ${step === s.id ? 'active' : step > s.id ? 'done' : ''}`}>
                <span className="step-index">{step > s.id ? '✓' : s.id}</span>
                <span>{s.title}</span>
              </div>
            ))}
          </div>

          {error && (
            <div className="alert-box error" style={{ marginBottom: 16 }}>
              <span>{error}</span>
            </div>
          )}

          <form className="card-panel" onSubmit={handleSubmit}>
            {step === 1 && (
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="wiz-bank" className="form-label">Preferred Bank / Lender</label>
                  <select
                    id="wiz-bank"
                    className="form-control"
                    value={form.preferredBank}
                    onChange={(e) => setForm((p) => ({ ...p, preferredBank: e.target.value }))}
                  >
                    <option value="Best Matched Lender">Auto-Match Lowest Rate Lender</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.bank_name}>
                        {b.bank_name} ({b.interest_rate_min}% p.a.)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-amount" className="form-label">
                    Requested Loan Amount (₹{Number(loan.min_amount || 5000).toLocaleString('en-IN')} – {formatINR(loan.max_amount)})
                  </label>
                  <input
                    id="wiz-amount"
                    type="number"
                    min={loan.min_amount || 5000}
                    max={loan.max_amount || 500000000}
                    className="form-control tabular-nums"
                    value={form.requestedAmount}
                    onChange={(e) => setForm((p) => ({ ...p, requestedAmount: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-tenure" className="form-label">
                    Repayment Tenure (3 – {loan.max_tenure_months || 360} Months)
                  </label>
                  <input
                    id="wiz-tenure"
                    type="number"
                    min={3}
                    max={loan.max_tenure_months || 360}
                    className="form-control tabular-nums"
                    value={form.tenureMonths}
                    onChange={(e) => setForm((p) => ({ ...p, tenureMonths: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-purpose" className="form-label">Loan Purpose / Note</label>
                  <input
                    id="wiz-purpose"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Home renovation / Working capital"
                    value={form.purpose}
                    onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                  />
                </div>

                {/* Tailored product-specific wizard fields */}
                {specificFields.map((sf) => (
                  <div key={sf.name} className="form-group">
                    <label htmlFor={`wiz-sf-${sf.name}`} className="form-label">{sf.label}</label>
                    {sf.options ? (
                      <select
                        id={`wiz-sf-${sf.name}`}
                        className="form-control"
                        required={Boolean(sf.required)}
                        value={form.formDetails[sf.name] || ''}
                        onChange={(e) => handleSpecificChange(sf.name, e.target.value)}
                      >
                        <option value="">Select option</option>
                        {sf.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`wiz-sf-${sf.name}`}
                        type={sf.type || 'text'}
                        className="form-control"
                        placeholder={sf.placeholder}
                        required={Boolean(sf.required)}
                        value={form.formDetails[sf.name] || ''}
                        onChange={(e) => handleSpecificChange(sf.name, e.target.value)}
                      />
                    )}
                  </div>
                ))}

                <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      if (validateStep1()) setStep(2);
                    }}
                  >
                    <span>Continue to KYC &amp; Income</span>
                    <ArrowRight size={16} className="rtl-flip" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="wiz-name" className="form-label">Applicant Full Name *</label>
                  <input
                    id="wiz-name"
                    type="text"
                    className="form-control"
                    value={form.applicantName}
                    onChange={(e) => setForm((p) => ({ ...p, applicantName: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-email" className="form-label">Email Address *</label>
                  <input
                    id="wiz-email"
                    type="email"
                    className="form-control"
                    value={form.applicantEmail}
                    onChange={(e) => setForm((p) => ({ ...p, applicantEmail: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-phone" className="form-label">Mobile Number *</label>
                  <input
                    id="wiz-phone"
                    type="tel"
                    className="form-control"
                    placeholder="10-digit mobile number"
                    value={form.applicantPhone}
                    onChange={(e) => setForm((p) => ({ ...p, applicantPhone: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-pan" className="form-label">PAN Number (Optional for estimate, recommended)</label>
                  <input
                    id="wiz-pan"
                    type="text"
                    className="form-control font-mono"
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    value={form.panNumber}
                    onChange={(e) => setForm((p) => ({ ...p, panNumber: e.target.value.toUpperCase() }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-employment" className="form-label">Employment Profile</label>
                  <select
                    id="wiz-employment"
                    className="form-control"
                    value={form.employmentType}
                    onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))}
                  >
                    <option value="Salaried">Salaried Individual</option>
                    <option value="Self-Employed">Self-Employed / Proprietor</option>
                    <option value="Professional">Self-Employed Professional (CA / Doctor)</option>
                    <option value="Farmer / Agri">Farmer / Agri Enterprise</option>
                    <option value="Student">Student (with Co-Applicant)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="wiz-income" className="form-label">Net Monthly Income (₹)</label>
                  <input
                    id="wiz-income"
                    type="number"
                    min={0}
                    className="form-control tabular-nums"
                    value={form.monthlyIncome}
                    onChange={(e) => setForm((p) => ({ ...p, monthlyIncome: e.target.value }))}
                  />
                </div>

                <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                    <ArrowLeft size={16} className="rtl-flip" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      if (validateStep2()) setStep(3);
                    }}
                  >
                    <span>Review Summary</span>
                    <ArrowRight size={16} className="rtl-flip" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: 21 }}>
                  Review Your Application
                </h3>

                <div className="form-grid" style={{ marginBottom: 18 }}>
                  <div className="card-panel" style={{ padding: 14, background: 'var(--bg-canvas)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loan Program &amp; Bank</div>
                    <strong>{loan?.name} · {form.preferredBank}</strong>
                  </div>
                  <div className="card-panel tabular-nums" style={{ padding: 14, background: 'var(--bg-canvas)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Amount &amp; Tenure</div>
                    <strong>{formatINR(form.requestedAmount)} for {form.tenureMonths} months</strong>
                  </div>
                  <div className="card-panel" style={{ padding: 14, background: 'var(--bg-canvas)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Applicant</div>
                    <strong>{form.applicantName} ({form.applicantPhone})</strong>
                  </div>
                  <div className="card-panel" style={{ padding: 14, background: 'var(--bg-canvas)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Income &amp; PAN</div>
                    <strong>{formatINR(form.monthlyIncome)}/mo · {form.panNumber || 'Not provided'}</strong>
                  </div>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: 14,
                    borderRadius: 10,
                    background: 'var(--cobalt-50)',
                    border: '1px solid #bfdbfe',
                    fontSize: 13.5,
                    cursor: 'pointer',
                    marginBottom: 18,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={form.consentAccepted}
                    onChange={(e) => setForm((p) => ({ ...p, consentAccepted: e.target.checked }))}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    I authorize <strong>SAB Loanss (Genius Softtech Pvt Ltd)</strong> and its partner RBI-regulated lenders to evaluate my credit profile and contact me via email/SMS/call regarding this application, in line with our <Link to="/privacy-policy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.
                  </span>
                </label>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                    <ArrowLeft size={16} />
                    <span>Edit Details</span>
                  </button>
                  <button type="submit" className="btn btn-emerald btn-lg" disabled={submitting}>
                    <ShieldCheck size={17} />
                    <span>{submitting ? 'Submitting Application...' : 'Confirm & Submit Application'}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        </>
      )}
    </div>
  );
}
