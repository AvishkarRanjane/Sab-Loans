const LOAN_CATEGORIES = [
  {
    slug: 'personal-loan',
    name: 'Personal Loan',
    short_tag: 'Unsecured Instant Credit',
    badge: 'Most Popular',
    theme_key: 'blue',
    has_wizard: 1,
    min_rate: 10.25,
    max_rate: 18.5,
    min_amount: 50000,
    max_amount: 4000000,
    max_tenure_months: 72,
    processing_fee_text: '0.99% - 2.50% + GST',
    summary:
      'Paperless unsecured personal loans for medical emergencies, weddings, home renovation, or debt consolidation with 24-hour disbursal.',
    eligibility_salaried: [
      'Age between 21 and 58 years',
      'Minimum net monthly salary of ₹25,000',
      'At least 1 year total work experience (6 months in current firm)',
      'Credit score 700+ preferred for lowest APR',
    ],
    eligibility_self_employed: [
      'Age between 23 and 65 years',
      'Minimum 2 years of continuous business vintage',
      'Minimum annual ITR income of ₹4.5 Lakhs',
      'Clean 12-month bank statement without cheque bounces',
    ],
    documents: ['PAN Card & Aadhaar Card', 'Last 3 months salary slips / 2 yrs ITR', 'Last 6 months bank statement'],
    features: ['Zero collateral required', 'Flexible 12 to 72 months tenure', 'Zero hidden prepayment surprises'],
  },
  {
    slug: 'business-loan',
    name: 'Business Loan',
    short_tag: 'MSME & Working Capital',
    badge: 'MSME Boost',
    theme_key: 'indigo',
    has_wizard: 1,
    min_rate: 11.5,
    max_rate: 21.0,
    min_amount: 100000,
    max_amount: 10000000,
    max_tenure_months: 60,
    processing_fee_text: '1.50% - 2.50% + GST',
    summary:
      'Scale inventory, machinery, or working capital with CGTMSE-backed & unsecured business term loans tailored for Indian SMEs.',
    eligibility_salaried: ['Available strictly for business owners, proprietors, partners & directors'],
    eligibility_self_employed: [
      'Business vintage of minimum 24 months',
      'Annual turnover above ₹20 Lakhs with GST filing',
      'Positive cashflow & audited financials (for loans > ₹25L)',
      'Promoter CIBIL score 700+',
    ],
    documents: ['GST Registration & Udyam Certificate', '2 Years ITR with Balance Sheet & P&L', '12 Months Current Account Statement'],
    features: ['Overdraft & term loan options', 'Up to ₹1 Crore without property collateral', 'Fast GST-data underwriting'],
  },
  {
    slug: 'home-loan',
    name: 'Home Loan',
    short_tag: 'Housing & Balance Transfer',
    badge: 'Lowest Rates',
    theme_key: 'teal',
    has_wizard: 1,
    min_rate: 8.35,
    max_rate: 10.65,
    min_amount: 500000,
    max_amount: 100000000,
    max_tenure_months: 360,
    processing_fee_text: '0.25% - 0.50% (Max ₹15,000)',
    summary:
      'Repo-linked home purchase, plot+construction, and balance transfer loans up to 30 years with doorstep legal & technical evaluation.',
    eligibility_salaried: [
      'Age 21 to 60 years at maturity',
      'Minimum monthly income ₹30,000',
      'Co-applicant option to enhance eligibility up to 90% LTV',
    ],
    eligibility_self_employed: [
      'Age 23 to 68 years at maturity',
      'Minimum 3 years ITR & business continuity',
      'Approved RERA / municipal property title',
    ],
    documents: ['Property Sale Agreement & Chain Deeds', 'PAN, Aadhaar & Address Proof', 'Salary Slips / 3 Years ITR & Form 16'],
    features: ['Up to 90% financing on property value', 'Zero foreclosure charges on floating rate', 'PMAY & Balance Transfer support'],
  },
  {
    slug: 'education-loan',
    name: 'Education Loan',
    short_tag: 'Domestic & Abroad Studies',
    badge: 'Global Study',
    theme_key: 'sky',
    has_wizard: 1,
    min_rate: 8.85,
    max_rate: 13.75,
    min_amount: 100000,
    max_amount: 15000000,
    max_tenure_months: 180,
    processing_fee_text: '₹5,000 - 1.00% + GST',
    summary:
      '100% tuition, living, and travel cover for premier Indian institutes and global universities with moratorium until graduation + 12 months.',
    eligibility_salaried: [
      'Indian citizen with confirmed admission letter',
      'Co-borrower (parent/guardian) with steady salary or ITR',
      'Non-collateral options up to ₹75 Lakhs for top global STEM/MBA admits',
    ],
    eligibility_self_employed: [
      'Co-applicant business owner with 2+ years ITR',
      'Collateral option (FD/property) for higher ticket limits',
    ],
    documents: ['University Admission / Offer Letter', 'Fee Structure & Academic Transcripts', 'Co-applicant KYC & Income Proof'],
    features: ['Moratorium during course period', 'Section 80E tax deduction benefits', 'Pre-visa sanction letters in 48 hrs'],
  },
  {
    slug: 'vehicle-loan',
    name: 'Vehicle Loan',
    short_tag: 'New Car, EV & Commercial',
    badge: 'EV Special',
    theme_key: 'cyan',
    has_wizard: 1,
    min_rate: 8.75,
    max_rate: 14.5,
    min_amount: 100000,
    max_amount: 15000000,
    max_tenure_months: 84,
    processing_fee_text: '₹1,500 - 1.00%',
    summary:
      'Drive home your new car, EV, superbike, or commercial fleet with up to 100% on-road financing and green EV interest concessions.',
    eligibility_salaried: [
      'Age 21 to 65 years',
      'Net monthly salary ₹20,000+',
      'Minimum 1 year employment stability',
    ],
    eligibility_self_employed: [
      'Minimum 2 years business existence',
      'Annual income ₹3.5 Lakhs+',
      'Clean banking track record',
    ],
    documents: ['Proforma Invoice from Dealer', 'PAN, Aadhaar & Driving License', '3 Months Bank Statement & Income Proof'],
    features: ['Up to 100% on-road funding', '0.25% rate discount on Electric Vehicles', 'Same-day dealer delivery order'],
  },
  {
    slug: 'credit-card',
    name: 'Credit Card',
    short_tag: 'Rewards, Cashback & EMI',
    badge: 'Zero Joining Fee*',
    theme_key: 'violet',
    has_wizard: 1,
    min_rate: 13.5,
    max_rate: 39.0,
    min_amount: 25000,
    max_amount: 1500000,
    max_tenure_months: 36,
    processing_fee_text: '₹0 - ₹2,500 Annual (Waivable)',
    summary:
      'Curated lifetime-free cashback, airport lounge travel, and low-APR credit card loan-on-card programs from top Indian issuers.',
    eligibility_salaried: [
      'Age 21 to 60 years',
      'Monthly income ₹20,000+ (Metro) / ₹15,000+ (Non-Metro)',
      'Credit score 720+ recommended',
    ],
    eligibility_self_employed: [
      'Age 21 to 65 years',
      'Annual ITR ₹4 Lakhs+',
      'Existing active banking relationship',
    ],
    documents: ['PAN & Aadhaar Video KYC', 'Latest Salary Slip or ITR Acknowledgement'],
    features: ['5% accelerated cashback & lounge access', 'Instant virtual card activation', 'Convert big spends to 13.5% smart EMIs'],
  },
  {
    slug: 'top-up-loan',
    name: 'Top-Up Loan',
    short_tag: 'Extra Funds on Existing Loan',
    badge: 'Low Paperwork',
    theme_key: 'blue',
    has_wizard: 1,
    min_rate: 8.65,
    max_rate: 12.25,
    min_amount: 100000,
    max_amount: 10000000,
    max_tenure_months: 240,
    processing_fee_text: '0.50% - 1.00%',
    summary:
      'Unlock extra liquidity over your existing Home, LAP, or Personal loan at near-mortgage interest rates with minimal incremental KYC.',
    eligibility_salaried: [
      'At least 12 EMIs paid cleanly on existing loan',
      'Zero DPD / overdue track in last 12 months',
      'Sufficient property headroom or income FOIR',
    ],
    eligibility_self_employed: [
      '12+ months satisfactory repayment history',
      'Updated GST/ITR showing sustained cashflow',
    ],
    documents: ['Existing Loan Sanction Letter & SOA', '6 Months Repayment Bank Statement', 'Updated Income Proof'],
    features: ['Significantly cheaper than personal loans', 'Unrestricted end-use flexibility', 'Quick 48-hour sanction'],
  },
  {
    slug: 'loan-against-share',
    name: 'Loan Against Share',
    short_tag: 'Pledge Demat & Mutual Funds',
    badge: 'Keep Dividends',
    theme_key: 'slate',
    has_wizard: 1,
    min_rate: 9.25,
    max_rate: 12.75,
    min_amount: 50000,
    max_amount: 50000000,
    max_tenure_months: 36,
    processing_fee_text: '0.50% + Stamp Duty',
    summary:
      'Raise instant overdraft liquidity against Nifty-500 shares, Equity/Debt Mutual Funds, or Bonds without selling your long-term wealth.',
    eligibility_salaried: [
      'Indian resident with active NSDL / CDSL Demat account',
      'Approved list of equity shares or MF units',
      'Up to 50% LTV on equity, 80% on debt funds',
    ],
    eligibility_self_employed: [
      'Resident individuals, HUFs, and corporates eligible',
      'Digital e-pledge via NSDL/CDSL OTP',
    ],
    documents: ['PAN & Aadhaar e-KYC', 'CDSL/NSDL Holding Statement (CAS)', 'Cancelled Cheque for Overdraft Link'],
    features: ['Pay interest ONLY on utilized overdraft amount', 'Continue earning dividends & capital upside', 'Zero prepayment penalty'],
  },
  {
    slug: 'group-finance',
    name: 'Group Finance',
    short_tag: 'SHG, JLG & Micro-Enterprise',
    badge: 'Community Impact',
    theme_key: 'emerald',
    has_wizard: 1,
    min_rate: 12.0,
    max_rate: 22.0,
    min_amount: 25000,
    max_amount: 2500000,
    max_tenure_months: 36,
    processing_fee_text: '1.00% + GST',
    summary:
      'RBI-compliant Joint Liability Group (JLG) and Women Self-Help Group (SHG) micro-finance credit for retail, dairy, craft & livelihood ventures.',
    eligibility_salaried: ['Designed for SHG/JLG group collectives of 4 to 20 members'],
    eligibility_self_employed: [
      '4 to 20 group members residing in the same locality',
      'Active micro-enterprise or income-generating activity',
      'Mandatory group peer guarantee & KYC verification',
    ],
    documents: ['Group Resolution & Member Roster', 'Aadhaar & Voter ID of Members', 'SHG/JLG Savings Passbook'],
    features: ['No hard collateral required', 'Weekly, fortnightly, or monthly repayment cycles', 'Priority women entrepreneur pricing'],
  },
  {
    slug: 'construction-finance',
    name: 'Construction Finance',
    short_tag: 'Builder & Plot Projects',
    badge: 'High Ticket',
    theme_key: 'amber',
    has_wizard: 1,
    min_rate: 10.5,
    max_rate: 15.25,
    min_amount: 2500000,
    max_amount: 250000000,
    max_tenure_months: 84,
    processing_fee_text: '0.75% - 1.25%',
    summary:
      'Tranche-linked project & residential construction finance for developers, contractors, and self-build landowners with RERA escrow alignment.',
    eligibility_salaried: ['Self-construction plots with approved municipal building plan'],
    eligibility_self_employed: [
      'Minimum 3 years real estate / civil contracting experience',
      'Clear land title & RERA / municipal commencement certificate',
      'Detailed project cost & cashflow projection',
    ],
    documents: ['Approved Building Plan & Commencement Certificate', 'Land Title Search Report & Valuation', 'CA-Certified Cost Estimate & 3 Yrs Financials'],
    features: ['Stage-wise disbursement aligned to construction milestones', 'Interest-only during initial construction moratorium', 'Dedicated technical & legal desk'],
  },
  {
    slug: 'instant-loan',
    name: 'Instant Loan',
    short_tag: '10-Minute Digital Disbursal',
    badge: 'Fast Track',
    theme_key: 'blue',
    has_wizard: 1,
    min_rate: 12.9,
    max_rate: 26.0,
    min_amount: 10000,
    max_amount: 1000000,
    max_tenure_months: 36,
    processing_fee_text: '1.50% - 3.00%',
    summary:
      '100% digital Aadhaar + Account Aggregator instant cash credit deposited directly into your bank account in under 15 minutes.',
    eligibility_salaried: [
      'Age 21 to 55 years',
      'Monthly salary ₹18,000+ via bank transfer',
      'Aadhaar linked with active mobile number',
    ],
    eligibility_self_employed: [
      'Active UPI / bank inflows above ₹25,000/month',
      'Valid PAN & e-Sign readiness',
    ],
    documents: ['Paperless Aadhaar & PAN e-KYC', 'Account Aggregator / NetBanking 3-Month Fetch'],
    features: ['Zero physical branch visit', 'Instant sanction decision in 3 minutes', 'Flexible 3 to 36 month EMI'],
  },
  {
    slug: 'gold-loan',
    name: 'Gold Loan',
    short_tag: '18K-24K Jewellery Credit',
    badge: '30-Min Release',
    theme_key: 'gold',
    has_wizard: 1,
    min_rate: 8.7,
    max_rate: 15.5,
    min_amount: 20000,
    max_amount: 10000000,
    max_tenure_months: 36,
    processing_fee_text: '₹0 - 0.50% (Zero on Select Plans)',
    summary:
      'High per-gram valuation up to 75% LTV against 18K-24K gold ornaments with insured vault custody and bullet or monthly interest options.',
    eligibility_salaried: [
      'Any Indian citizen aged 18 to 75 years owning gold jewellery',
      'No strict CIBIL threshold required',
    ],
    eligibility_self_employed: [
      'No income proof mandatory for standard gold loan slabs',
      'Instant valuation at branch or doorstep vault van',
    ],
    documents: ['PAN Card / Aadhaar / Passport', 'Gold Ornaments (18K to 24K Purity)'],
    features: ['Up to 75% RBI maximum LTV per gram', 'Pay only monthly interest, principal at closure', 'Free biometric vault insurance'],
  },
  {
    slug: 'agriculture-loan',
    name: 'Agriculture Loan',
    short_tag: 'KCC, Dairy & Agri-Equipment',
    badge: 'Farmer First',
    theme_key: 'green',
    has_wizard: 1,
    min_rate: 7.0,
    max_rate: 11.5,
    min_amount: 25000,
    max_amount: 5000000,
    max_tenure_months: 84,
    processing_fee_text: 'Nil up to ₹3 Lakhs (KCC)',
    summary:
      'Subsidized Kisan Credit Card (KCC), tractor & harvester finance, drip irrigation, polyhouse, and dairy farm loans aligned to harvest cycles.',
    eligibility_salaried: ['Allied agri-entrepreneurs & dairy cooperatives eligible'],
    eligibility_self_employed: [
      'Individual farmers, tenant cultivators, or FPO members',
      'Valid 7/12 extract, Khasra/Khatauni, or lease agreement',
      'Repayment aligned with Kharif / Rabi harvest cycles',
    ],
    documents: ['7/12 Land Record / Khasra-Khatauni', 'Aadhaar & Bank Passbook', 'Dealer Quote (for tractor/machinery loans)'],
    features: ['Interest subvention from 4% effective rate on prompt KCC', 'Harvest-linked half-yearly/annual repayments', 'Zero processing fee up to ₹3 Lakhs'],
  },
];

const BANK_OFFERS = [
  // Personal Loan
  { loan_slug: 'personal-loan', bank_name: 'HDFC Bank', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 10.5, interest_rate_max: 16.5, processing_fee: 'Up to ₹4,999', max_tenure_years: 6, min_loan_amount: 50000, max_loan_amount: 4000000, approval_time: '10 Mins (Pre-approved) / 24 Hrs', special_offers: 'Zero physical docs for salary account holders', rating: 4.8 },
  { loan_slug: 'personal-loan', bank_name: 'State Bank of India (SBI)', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 10.3, interest_rate_max: 14.3, processing_fee: '1.00% + GST', max_tenure_years: 6, min_loan_amount: 50000, max_loan_amount: 3000000, approval_time: '24-48 Hours', special_offers: 'Zero prepayment penalty on Xpress Credit', rating: 4.7 },
  { loan_slug: 'personal-loan', bank_name: 'ICICI Bank', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 10.75, interest_rate_max: 17.0, processing_fee: 'Up to 2.00%', max_tenure_years: 6, min_loan_amount: 50000, max_loan_amount: 5000000, approval_time: '4 Hours', special_offers: 'Instant e-Mandate digital disbursal', rating: 4.7 },
  { loan_slug: 'personal-loan', bank_name: 'Axis Bank', bank_code: 'AXIS', logo_color: '#881337', interest_rate_min: 10.85, interest_rate_max: 17.5, processing_fee: '1.50% - 2.00%', max_tenure_years: 5, min_loan_amount: 50000, max_loan_amount: 4000000, approval_time: '24 Hours', special_offers: '24x7 Flexi EMI date choice', rating: 4.6 },
  { loan_slug: 'personal-loan', bank_name: 'IDFC FIRST Bank', bank_code: 'IDFC', logo_color: '#9f1239', interest_rate_min: 10.49, interest_rate_max: 18.0, processing_fee: 'Up to 2.00%', max_tenure_years: 5, min_loan_amount: 20000, max_loan_amount: 2500000, approval_time: '3 Hours', special_offers: 'Zero foreclosure after 12 EMIs', rating: 4.6 },
  { loan_slug: 'personal-loan', bank_name: 'Kotak Mahindra Bank', bank_code: 'KOTAK', logo_color: '#dc2626', interest_rate_min: 10.99, interest_rate_max: 17.99, processing_fee: 'Up to 2.50%', max_tenure_years: 6, min_loan_amount: 50000, max_loan_amount: 3500000, approval_time: '24 Hours', special_offers: 'Part-prepayment up to 20% annually free', rating: 4.5 },

  // Business Loan
  { loan_slug: 'business-loan', bank_name: 'HDFC Bank Business', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 11.75, interest_rate_max: 18.5, processing_fee: '1.50% + GST', max_tenure_years: 4, min_loan_amount: 100000, max_loan_amount: 7500000, approval_time: '48 Hours', special_offers: 'Dropline Overdraft facility included', rating: 4.8 },
  { loan_slug: 'business-loan', bank_name: 'SBI SME Business', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 11.5, interest_rate_max: 15.25, processing_fee: '1.00% + GST', max_tenure_years: 5, min_loan_amount: 200000, max_loan_amount: 10000000, approval_time: '3-5 Days', special_offers: 'CGTMSE collateral-free guarantee option', rating: 4.7 },
  { loan_slug: 'business-loan', bank_name: 'Bajaj Finserv SME', bank_code: 'BAJAJ', logo_color: '#0369a1', interest_rate_min: 13.0, interest_rate_max: 21.0, processing_fee: '2.00% + GST', max_tenure_years: 5, min_loan_amount: 200000, max_loan_amount: 8000000, approval_time: '24 Hours', special_offers: 'Flexi Hybrid OD — pay interest only on usage', rating: 4.6 },
  { loan_slug: 'business-loan', bank_name: 'ICICI Bank InstaBIZ', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 12.25, interest_rate_max: 19.0, processing_fee: '1.75% + GST', max_tenure_years: 4, min_loan_amount: 100000, max_loan_amount: 5000000, approval_time: '24 Hours', special_offers: 'GST-based instant credit line up to ₹50L', rating: 4.7 },

  // Home Loan
  { loan_slug: 'home-loan', bank_name: 'SBI Home Loan', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 8.35, interest_rate_max: 9.45, processing_fee: '0.35% (Max ₹10,000)', max_tenure_years: 30, min_loan_amount: 500000, max_loan_amount: 100000000, approval_time: '5-7 Days', special_offers: '0.05% concession for women co-owners', rating: 4.9 },
  { loan_slug: 'home-loan', bank_name: 'HDFC Bank Home', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 8.5, interest_rate_max: 9.6, processing_fee: '0.50% (Max ₹10,000)', max_tenure_years: 30, min_loan_amount: 500000, max_loan_amount: 100000000, approval_time: '4-6 Days', special_offers: 'Pre-approved RERA project fast-track', rating: 4.8 },
  { loan_slug: 'home-loan', bank_name: 'LIC Housing Finance', bank_code: 'LICHFL', logo_color: '#0f172a', interest_rate_min: 8.45, interest_rate_max: 9.85, processing_fee: '₹10,000 Flat', max_tenure_years: 30, min_loan_amount: 500000, max_loan_amount: 75000000, approval_time: '5-7 Days', special_offers: 'Griha Varishtha pensioner-friendly option', rating: 4.7 },
  { loan_slug: 'home-loan', bank_name: 'Bank of Baroda', bank_code: 'BOB', logo_color: '#ea580c', interest_rate_min: 8.4, interest_rate_max: 9.75, processing_fee: 'Nil on Balance Transfer', max_tenure_years: 30, min_loan_amount: 500000, max_loan_amount: 100000000, approval_time: '5-7 Days', special_offers: 'Zero processing fee on BT + Top-up', rating: 4.6 },
  { loan_slug: 'home-loan', bank_name: 'ICICI Bank Home', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 8.65, interest_rate_max: 9.9, processing_fee: '0.50%', max_tenure_years: 30, min_loan_amount: 500000, max_loan_amount: 100000000, approval_time: '3-5 Days', special_offers: 'Instant digital sanction letter in 24 hrs', rating: 4.7 },

  // Education Loan
  { loan_slug: 'education-loan', bank_name: 'SBI Scholar Loan', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 8.85, interest_rate_max: 10.5, processing_fee: 'Nil (Up to ₹20L)', max_tenure_years: 15, min_loan_amount: 100000, max_loan_amount: 15000000, approval_time: '3-5 Days', special_offers: 'Zero collateral up to ₹40L for IIT/IIM/NIT', rating: 4.9 },
  { loan_slug: 'education-loan', bank_name: 'HDFC Credila', bank_code: 'CREDILA', logo_color: '#004c8f', interest_rate_min: 9.75, interest_rate_max: 13.25, processing_fee: '1.00% + GST', max_tenure_years: 14, min_loan_amount: 200000, max_loan_amount: 15000000, approval_time: '48 Hours', special_offers: 'Unsecured study abroad loans up to ₹75L', rating: 4.8 },
  { loan_slug: 'education-loan', bank_name: 'Bank of Baroda Scholar', bank_code: 'BOB', logo_color: '#ea580c', interest_rate_min: 9.15, interest_rate_max: 11.2, processing_fee: 'Refundable ₹7,500', max_tenure_years: 15, min_loan_amount: 100000, max_loan_amount: 12000000, approval_time: '4 Days', special_offers: '0.50% concession for female scholars', rating: 4.7 },
  { loan_slug: 'education-loan', bank_name: 'Avanse Education', bank_code: 'AVANSE', logo_color: '#0284c7', interest_rate_min: 10.5, interest_rate_max: 13.75, processing_fee: '1.00%', max_tenure_years: 15, min_loan_amount: 100000, max_loan_amount: 10000000, approval_time: '48 Hours', special_offers: 'Fast-track GRE/GMAT merit underwriting', rating: 4.5 },

  // Vehicle Loan
  { loan_slug: 'vehicle-loan', bank_name: 'HDFC New Car Loan', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 8.85, interest_rate_max: 11.5, processing_fee: '₹3,500', max_tenure_years: 7, min_loan_amount: 100000, max_loan_amount: 15000000, approval_time: '2 Hours', special_offers: 'Up to 100% ex-showroom + on-road cover', rating: 4.8 },
  { loan_slug: 'vehicle-loan', bank_name: 'SBI Green Car / Auto', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 8.75, interest_rate_max: 10.2, processing_fee: 'Nil on EVs', max_tenure_years: 8, min_loan_amount: 100000, max_loan_amount: 10000000, approval_time: '24 Hours', special_offers: '0.25% Green EV discount + zero fee', rating: 4.8 },
  { loan_slug: 'vehicle-loan', bank_name: 'ICICI Bank Auto', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 9.0, interest_rate_max: 12.25, processing_fee: '₹4,000', max_tenure_years: 7, min_loan_amount: 100000, max_loan_amount: 12000000, approval_time: '4 Hours', special_offers: 'Pre-approved instant dealer DO letter', rating: 4.7 },
  { loan_slug: 'vehicle-loan', bank_name: 'Kotak Mahindra Prime', bank_code: 'KOTAK', logo_color: '#dc2626', interest_rate_min: 9.25, interest_rate_max: 13.5, processing_fee: '0.75%', max_tenure_years: 7, min_loan_amount: 100000, max_loan_amount: 10000000, approval_time: '6 Hours', special_offers: 'Flexible balloon EMI option for luxury cars', rating: 4.5 },

  // Credit Card
  { loan_slug: 'credit-card', bank_name: 'HDFC Millennia / Regalia', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 14.0, interest_rate_max: 36.0, processing_fee: '₹0 - ₹1,000 (Waivable)', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 1500000, approval_time: '24 Hours', special_offers: '5% cashback on Amazon/Flipkart + lounge access', rating: 4.8 },
  { loan_slug: 'credit-card', bank_name: 'ICICI Coral / Amazon Pay', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 14.5, interest_rate_max: 38.0, processing_fee: 'Lifetime Free*', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 1200000, approval_time: '15 Mins Digital', special_offers: 'Lifetime free with instant virtual card', rating: 4.8 },
  { loan_slug: 'credit-card', bank_name: 'SBI SimplyCLICK / Prime', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 15.0, interest_rate_max: 39.0, processing_fee: '₹499 (Welcome Voucher)', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 1000000, approval_time: '48 Hours', special_offers: '10X online reward points & Encash EMI', rating: 4.6 },
  { loan_slug: 'credit-card', bank_name: 'IDFC FIRST Wealth/Select', bank_code: 'IDFC', logo_color: '#9f1239', interest_rate_min: 13.5, interest_rate_max: 35.0, processing_fee: 'Lifetime Free', max_tenure_years: 3, min_loan_amount: 30000, max_loan_amount: 1500000, approval_time: '30 Mins', special_offers: 'Lowest 0.75% monthly dynamic APR', rating: 4.7 },

  // Top-Up Loan
  { loan_slug: 'top-up-loan', bank_name: 'SBI Home Top-Up', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 8.65, interest_rate_max: 10.25, processing_fee: '₹2,000 Flat', max_tenure_years: 20, min_loan_amount: 100000, max_loan_amount: 10000000, approval_time: '48 Hours', special_offers: 'Lowest top-up rates for existing borrowers', rating: 4.8 },
  { loan_slug: 'top-up-loan', bank_name: 'HDFC Top-Up Advantage', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 8.9, interest_rate_max: 11.0, processing_fee: '0.50%', max_tenure_years: 15, min_loan_amount: 100000, max_loan_amount: 8000000, approval_time: '24 Hours', special_offers: 'Zero fresh property valuation needed', rating: 4.7 },
  { loan_slug: 'top-up-loan', bank_name: 'ICICI Express Top-Up', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 9.15, interest_rate_max: 12.25, processing_fee: '0.50%', max_tenure_years: 15, min_loan_amount: 100000, max_loan_amount: 7500000, approval_time: '24 Hours', special_offers: '1-click digital sanction via SOA upload', rating: 4.6 },

  // Loan Against Share
  { loan_slug: 'loan-against-share', bank_name: 'HDFC Securities LAS', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 9.5, interest_rate_max: 11.75, processing_fee: '0.50%', max_tenure_years: 3, min_loan_amount: 50000, max_loan_amount: 50000000, approval_time: '2 Hours', special_offers: 'Instant e-pledge over 950+ approved scrips', rating: 4.8 },
  { loan_slug: 'loan-against-share', bank_name: 'ICICI Bank LAS', bank_code: 'ICICI', logo_color: '#b91c1c', interest_rate_min: 9.65, interest_rate_max: 12.25, processing_fee: '0.50%', max_tenure_years: 3, min_loan_amount: 50000, max_loan_amount: 30000000, approval_time: '3 Hours', special_offers: 'Interest charged strictly on daily used limit', rating: 4.7 },
  { loan_slug: 'loan-against-share', bank_name: 'Mirae Asset Financial', bank_code: 'MIRAE', logo_color: '#ea580c', interest_rate_min: 9.25, interest_rate_max: 11.25, processing_fee: '₹999 Flat', max_tenure_years: 3, min_loan_amount: 50000, max_loan_amount: 20000000, approval_time: '15 Mins', special_offers: 'Zero foreclosure fee on Equity & MF pledge', rating: 4.7 },

  // Group Finance
  { loan_slug: 'group-finance', bank_name: 'Bandhan Bank JLG', bank_code: 'BANDHAN', logo_color: '#991b1b', interest_rate_min: 14.5, interest_rate_max: 21.0, processing_fee: '1.00%', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 1500000, approval_time: '48 Hours', special_offers: 'Doorstep group collection & micro-insurance', rating: 4.7 },
  { loan_slug: 'group-finance', bank_name: 'Ujjivan Small Finance', bank_code: 'UJJIVAN', logo_color: '#0f766e', interest_rate_min: 15.0, interest_rate_max: 22.0, processing_fee: '1.00%', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 2000000, approval_time: '48 Hours', special_offers: 'Women enterprise group rate rebate', rating: 4.6 },
  { loan_slug: 'group-finance', bank_name: 'NABARD SHG Linkage', bank_code: 'NABARD', logo_color: '#15803d', interest_rate_min: 12.0, interest_rate_max: 16.5, processing_fee: 'Nil', max_tenure_years: 3, min_loan_amount: 50000, max_loan_amount: 2500000, approval_time: '3-5 Days', special_offers: 'NRLM interest subvention compatible', rating: 4.8 },

  // Construction Finance
  { loan_slug: 'construction-finance', bank_name: 'SBI Project Realty', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 10.5, interest_rate_max: 12.75, processing_fee: '0.75%', max_tenure_years: 7, min_loan_amount: 5000000, max_loan_amount: 250000000, approval_time: '7-10 Days', special_offers: 'Milestone-linked RERA escrow drawdown', rating: 4.8 },
  { loan_slug: 'construction-finance', bank_name: 'HDFC Capital Construction', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 10.85, interest_rate_max: 13.75, processing_fee: '1.00%', max_tenure_years: 7, min_loan_amount: 2500000, max_loan_amount: 200000000, approval_time: '5-7 Days', special_offers: 'Interest-only during initial 18 months', rating: 4.7 },
  { loan_slug: 'construction-finance', bank_name: 'Tata Capital Realty', bank_code: 'TATA', logo_color: '#1d4ed8', interest_rate_min: 11.5, interest_rate_max: 15.25, processing_fee: '1.25%', max_tenure_years: 6, min_loan_amount: 2500000, max_loan_amount: 150000000, approval_time: '5 Days', special_offers: 'Structured repayment aligned to unit sales', rating: 4.6 },

  // Instant Loan
  { loan_slug: 'instant-loan', bank_name: 'HDFC Xpress Digital', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 12.9, interest_rate_max: 18.5, processing_fee: '1.50%', max_tenure_years: 3, min_loan_amount: 25000, max_loan_amount: 1000000, approval_time: '10 Minutes', special_offers: 'Account Aggregator zero-upload approval', rating: 4.8 },
  { loan_slug: 'instant-loan', bank_name: 'Navi Instant Cash', bank_code: 'NAVI', logo_color: '#16a34a', interest_rate_min: 13.5, interest_rate_max: 24.0, processing_fee: 'Zero Processing Fee*', max_tenure_years: 3, min_loan_amount: 10000, max_loan_amount: 800000, approval_time: '8 Minutes', special_offers: '100% paperless mobile KYC & IMPS credit', rating: 4.6 },
  { loan_slug: 'instant-loan', bank_name: 'KreditBee Flexi', bank_code: 'KB', logo_color: '#ca8a04', interest_rate_min: 14.5, interest_rate_max: 26.0, processing_fee: '2.00%', max_tenure_years: 3, min_loan_amount: 10000, max_loan_amount: 500000, approval_time: '12 Minutes', special_offers: 'Ideal for young salaried & thin-file profiles', rating: 4.5 },

  // Gold Loan
  { loan_slug: 'gold-loan', bank_name: 'SBI Gold Loan', bank_code: 'SBI', logo_color: '#1a56db', interest_rate_min: 8.7, interest_rate_max: 10.25, processing_fee: '0.25% (Min ₹250)', max_tenure_years: 3, min_loan_amount: 20000, max_loan_amount: 5000000, approval_time: '45 Minutes', special_offers: 'Lowest interest & zero hidden locker fee', rating: 4.9 },
  { loan_slug: 'gold-loan', bank_name: 'Muthoot Finance', bank_code: 'MUTHOOT', logo_color: '#b91c1c', interest_rate_min: 9.9, interest_rate_max: 15.5, processing_fee: 'Nil on Standard Schemes', max_tenure_years: 3, min_loan_amount: 15000, max_loan_amount: 10000000, approval_time: '15 Minutes', special_offers: 'Highest per-gram LTV & doorstep pickup', rating: 4.8 },
  { loan_slug: 'gold-loan', bank_name: 'HDFC Bank Gold', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 9.3, interest_rate_max: 13.5, processing_fee: '0.50%', max_tenure_years: 2, min_loan_amount: 25000, max_loan_amount: 7500000, approval_time: '30 Minutes', special_offers: 'Overdraft + Bullet repayment flexibility', rating: 4.7 },
  { loan_slug: 'gold-loan', bank_name: 'Manappuram Gold', bank_code: 'MANAPPURAM', logo_color: '#d97706', interest_rate_min: 10.2, interest_rate_max: 15.0, processing_fee: '₹0 - ₹500', max_tenure_years: 2, min_loan_amount: 10000, max_loan_amount: 5000000, approval_time: '20 Minutes', special_offers: 'Online gold top-up without re-visiting branch', rating: 4.6 },

  // Agriculture Loan
  { loan_slug: 'agriculture-loan', bank_name: 'SBI Kisan Credit Card', bank_code: 'SBI', logo_color: '#15803d', interest_rate_min: 7.0, interest_rate_max: 9.0, processing_fee: 'Nil up to ₹3 Lakhs', max_tenure_years: 5, min_loan_amount: 25000, max_loan_amount: 5000000, approval_time: '3-5 Days', special_offers: 'Effective 4% interest with prompt subsidy', rating: 4.9 },
  { loan_slug: 'agriculture-loan', bank_name: 'Bank of Baroda KCC', bank_code: 'BOB', logo_color: '#ea580c', interest_rate_min: 7.0, interest_rate_max: 9.75, processing_fee: 'Nil up to ₹3 Lakhs', max_tenure_years: 5, min_loan_amount: 25000, max_loan_amount: 3500000, approval_time: '4 Days', special_offers: 'Bundled crop & personal accident insurance', rating: 4.8 },
  { loan_slug: 'agriculture-loan', bank_name: 'HDFC Kisan Gold', bank_code: 'HDFC', logo_color: '#004c8f', interest_rate_min: 8.5, interest_rate_max: 11.5, processing_fee: '0.50%', max_tenure_years: 7, min_loan_amount: 50000, max_loan_amount: 5000000, approval_time: '48 Hours', special_offers: 'Covers tractors, solar pumps & cold storage', rating: 4.7 },
];

const BANNERS = [
  {
    title: 'Instant Personal Loans Up To ₹40 Lakhs',
    subtitle: 'Compare 35+ RBI-regulated banks, check real-time eligibility, and lock rates starting at 10.25% p.a.',
    cta_text: 'Apply Personal Loan',
    cta_link: '/apply/personal-loan',
    badge_text: '24-Hour Disbursal',
    slide_theme: 'slide-bg-0',
    media_url: '/images/advisory-office.jpg',
  },
  {
    title: 'Unlock Best Value on Gold Loans in 30 Mins',
    subtitle: 'Up to 75% LTV against 18K-24K jewellery with insured bank custody and rates from 8.70% p.a.',
    cta_text: 'Compare Gold Rates',
    cta_link: '/loans/gold-loan',
    badge_text: 'Zero Hidden Charges',
    slide_theme: 'slide-bg-1',
    media_url: '/images/gold-finance.jpg',
  },
  {
    title: 'Empowering Farmers with KCC & Agri Finance',
    subtitle: 'Crop loans, tractor financing, and solar irrigation credit starting at 7.00% with govt subvention.',
    cta_text: 'Explore Agri Loans',
    cta_link: '/apply/agriculture-loan',
    badge_text: 'Kisan First',
    slide_theme: 'slide-bg-2',
    media_url: '/images/gold-finance.jpg',
  },
  {
    title: 'Dream Home Loans From 8.35% p.a.',
    subtitle: 'Zero foreclosure on floating rates, 30-year tenure, and instant balance transfer savings.',
    cta_text: 'Check Home Eligibility',
    cta_link: '/apply/home-loan',
    badge_text: '90% Property Funding',
    slide_theme: 'slide-bg-3',
    media_url: '/images/home-loan-family.jpg',
  },
  {
    title: 'Fuel Your MSME Growth Up To ₹1 Crore',
    subtitle: 'Collateral-free business expansion, machinery, and dropline overdrafts powered by GST insights.',
    cta_text: 'Scale Your Business',
    cta_link: '/apply/business-loan',
    badge_text: 'MSME Priority',
    slide_theme: 'slide-bg-4',
    media_url: '/images/business-msme.jpg',
  },
  {
    title: 'Global & Domestic Education Financing',
    subtitle: '100% tuition & living cost coverage with full course moratorium and Section 80E tax deductions.',
    cta_text: 'Fund Your Degree',
    cta_link: '/apply/education-loan',
    badge_text: 'Pre-Visa Sanction',
    slide_theme: 'slide-bg-5',
    media_url: '/images/education-campus.jpg',
  },
  {
    title: 'Become a Certified SAB Loanss Channel Partner',
    subtitle: 'Earn industry-best payouts on every disbursed loan with real-time referral tracking and dedicated admin chat.',
    cta_text: 'Join Partner Network',
    cta_link: '/agent-channel-partner',
    badge_text: 'DSA Network',
    slide_theme: 'slide-bg-6',
    media_url: '/images/business-msme.jpg',
  },
  {
    title: 'Drive Your Next Car or EV With 100% Funding',
    subtitle: 'Special 0.25% green rate concession on electric vehicles with instant dealer delivery orders.',
    cta_text: 'Apply Vehicle Loan',
    cta_link: '/apply/vehicle-loan',
    badge_text: 'EV Green Discount',
    slide_theme: 'slide-bg-7',
    media_url: '/images/advisory-office.jpg',
  },
];

const BLOG_POSTS = [
  {
    slug: 'improve-cibil-score-above-750-in-90-days',
    title: 'How to Lift Your CIBIL Score Above 750 in 90 Days Before Applying for a Loan',
    excerpt:
      'Discover the exact 30% credit utilization rule, dispute checklist, and hard-inquiry pacing lenders use to unlock lowest-tier APR slabs.',
    content: `Your credit score is the single strongest lever determining whether a bank offers you 10.25% or 16.50% on a Personal Loan — or 8.35% versus 9.40% on a Home Loan.

1. Keep Credit Utilization Under 30%
Even if you pay your credit card bill in full every month, banks report your statement balance to bureaus. Paying down high utilization mid-cycle drops utilization immediately.

2. Never Close Your Oldest Credit Card
Credit age makes up ~15% of your score. Keeping a zero-fee older card active with a small recurring utility preserves average account age.

3. Space Out Applications & Compare First
Multiple direct bank applications trigger clustered hard inquiries. Using SAB Loanss bank comparison tables lets you evaluate rates, fees, and eligibility criteria across 35+ lenders before committing to a single formal submission.

4. Audit Your Credit Report for Stale DPDs
Download your annual bureau report and raise an online dispute for any closed loan still showing "Active" or erroneous overdue markers.`,
    category: 'Credit Health',
    author_name: 'Aarav Kulkarni',
    author_role: 'Head of Credit Underwriting',
    read_time: '6 min read',
    cover_image: '/images/advisory-office.jpg',
    is_featured: 1,
    views_count: 1420,
  },
  {
    slug: 'home-loan-balance-transfer-savings-guide-2026',
    title: 'Home Loan Balance Transfer Math: When a 0.65% Rate Drop Saves ₹8.4 Lakhs',
    excerpt:
      'Learn how to calculate net break-even after stamp duty and processing fees before switching your housing loan to a lower repo-linked rate.',
    content: `Many Indian homeowners continue paying 9.25%+ on older MCLR or high-spread home loans without realizing that current repo-linked benchmarks sit closer to 8.35% - 8.65%.

When Does a Balance Transfer Make Sense?
- Remaining tenure exceeds 7 years.
- Interest rate spread differential is at least 0.50% (50 bps).
- Outstanding principal is above ₹20 Lakhs.

Remember: RBI mandates ZERO prepayment/foreclosure fees on floating-rate individual home loans. Pair your transfer with a Top-Up Loan at mortgage rates instead of taking an expensive personal loan for interior renovation.`,
    category: 'Home Buying',
    author_name: 'Meera Deshmukh',
    author_role: 'Mortgage Advisory Lead',
    read_time: '5 min read',
    cover_image: '/images/home-loan-family.jpg',
    is_featured: 0,
    views_count: 980,
  },
  {
    slug: 'msme-gst-underwriting-collateral-free-loans',
    title: 'How GST Returns & Account Aggregator Unlock Collateral-Free MSME Loans in 48 Hours',
    excerpt:
      'Skip weeks of paper files. See what lenders verify in your GSTR-3B filings and banking cashflows for ₹10L to ₹1 Cr business loans.',
    content: `Gone are the days when small manufacturers and traders had to pledge residential property just to fund seasonal inventory.

Modern Indian lenders evaluate MSME borrowers through three clean digital signals:
1. GSTR-1 vs GSTR-3B consistency over the last 12 months.
2. Average Monthly Bank Balance (ABB) and zero inward cheque/ECS bounce history.
3. Clean CIBIL Commercial Rank (CMR-1 to CMR-4) alongside promoter personal credit health.

Tip: Channel at least 75% of business receipts through your primary current account to maximize your automated working capital limit.`,
    category: 'MSME & Business',
    author_name: 'Rohan Iyer',
    author_role: 'SME Lending Specialist',
    read_time: '5 min read',
    cover_image: '/images/business-msme.jpg',
    is_featured: 0,
    views_count: 745,
  },
  {
    slug: 'gold-loan-vs-personal-loan-cost-comparison',
    title: 'Gold Loan vs Personal Loan: Real Interest, Speed & Tax Nuances Compared',
    excerpt:
      'Need ₹5 Lakhs urgently? Compare bullet gold loans against unsecured personal loans across APR, processing fees, and foreclosure freedom.',
    content: `When urgent cash is needed for medical bills, business bridge liquidity, or education fees, borrowers often debate between pledging idle family gold and taking a personal loan.

Gold Loan Advantages:
- Rates typically 2% to 5% lower (8.70% - 13.5% vs 10.5% - 18%).
- 30-minute turnaround with minimal credit score barrier.
- Bullet repayment lets you service only monthly interest.

Personal Loan Advantages:
- Zero physical collateral or ornament handling.
- Higher tenure up to 6 years for smaller monthly EMIs.

Use our Universal EMI Calculator on the home page to compare both scenarios down to the exact rupee.`,
    category: 'Personal Finance',
    author_name: 'Sneha Joshi',
    author_role: 'Senior Financial Planner',
    read_time: '4 min read',
    cover_image: '/images/gold-finance.jpg',
    is_featured: 0,
    views_count: 865,
  },
  {
    slug: 'section-80e-education-loan-tax-benefits',
    title: 'Section 80E & Moratorium Rules: Smart Planning for Study-Abroad Education Loans',
    excerpt:
      'Maximize uncapped tax deductions on education loan interest and avoid compounding surprises during your university moratorium.',
    content: `Section 80E of the Income Tax Act allows an uncapped deduction on the entire interest portion paid on a qualifying education loan for up to 8 assessment years.

Pro Tip for Students & Parents:
Even during the study moratorium (when full EMI isn't mandatory), servicing simple monthly interest keeps total loan cost 14%-18% lower after graduation and builds an early positive credit track.`,
    category: 'Education',
    author_name: 'Vikram Nair',
    author_role: 'Education Finance Desk',
    read_time: '5 min read',
    cover_image: '/images/education-campus.jpg',
    is_featured: 0,
    views_count: 610,
  },
  {
    slug: 'kisan-credit-card-subvention-benefits-explained',
    title: 'Kisan Credit Card (KCC) & Agri Term Loans: Effective 4% Interest Guide',
    excerpt:
      'A clear breakdown of how prompt-repayment subvention works for crop cycles, dairy farms, and modern solar irrigation upgrades.',
    content: `Under Government of India interest subvention schemes, farmers holding active Kisan Credit Cards up to ₹3 Lakhs pay 7% p.a. initially — and receive an extra 3% prompt-repayment incentive, reducing the effective cost to 4% p.a.!

Beyond seasonal crop inputs, SAB Loanss connects rural borrowers with specialized equipment finance for tractors, polyhouses, drip irrigation, and dairy expansion.`,
    category: 'Agriculture',
    author_name: 'Prakash Patil',
    author_role: 'Rural Credit Advisor',
    read_time: '4 min read',
    cover_image: '/images/advisory-office.jpg',
    is_featured: 0,
    views_count: 530,
  },
];

const JOBS = [
  {
    title: 'Senior Credit Underwriter — Retail & MSME',
    department: 'Credit & Risk',
    location: 'Thane West, Maharashtra (Hybrid)',
    employment_type: 'Full-Time',
    experience_range: '4 - 7 Years',
    salary_range: '₹12L - ₹18L CTC',
    description:
      'Lead credit policy calibration, bank matchmaking rules, and complex MSME/Mortgage case evaluations across our 35+ lender partnerships.',
    requirements: [
      '4+ years in retail/MSME credit underwriting at a bank, NBFC, or fintech',
      'Deep fluency in FOIR, LTV, GST reconciliation & CIBIL CMR analysis',
      'Strong analytical rigor and RBI digital lending compliance familiarity',
    ],
  },
  {
    title: 'Full-Stack Node.js & React Engineer',
    department: 'Engineering',
    location: 'Thane West / Remote India',
    employment_type: 'Full-Time',
    experience_range: '2 - 5 Years',
    salary_range: '₹10L - ₹16L CTC',
    description:
      'Architect scalable loan origination workflows, Account Aggregator integrations, and multi-role partner portals using Node.js, React, and SQLite/PostgreSQL.',
    requirements: [
      'Strong production experience with React 18+, Node.js, Express & SQL',
      'Focus on OWASP security, clean API contracts, and automated testing',
      'Passion for building fast, accessible multilingual Indian consumer apps',
    ],
  },
  {
    title: 'Channel Partner & DSA Growth Manager',
    department: 'Partnerships',
    location: 'Mumbai Metropolitan & Pune',
    employment_type: 'Full-Time',
    experience_range: '2 - 5 Years',
    salary_range: '₹6L - ₹10L + Incentives',
    description:
      'Onboard, train, and activate independent financial advisors, CAs, and regional DSAs onto the SAB Loanss Channel Partner Portal.',
    requirements: [
      'Proven DSA / financial distribution network experience',
      'Strong relationship management in English, Hindi, or Marathi',
      'Ability to coach agents on documentation quality and rapid payouts',
    ],
  },
  {
    title: 'Financial Content & SEO Strategist',
    department: 'Growth & Advisory',
    location: 'Remote India',
    employment_type: 'Full-Time',
    experience_range: '1 - 4 Years',
    salary_range: '₹5L - ₹9L CTC',
    description:
      'Craft plain-language guides on credit health, RBI guidelines, home loans, and MSME finance across English and regional Indian languages.',
    requirements: [
      'Portfolio of clear consumer-finance or banking explainers',
      'Strong grasp of Indian tax, RBI lending, and EMI mechanics',
    ],
  },
];

module.exports = {
  LOAN_CATEGORIES,
  BANK_OFFERS,
  BANNERS,
  BLOG_POSTS,
  JOBS,
};
