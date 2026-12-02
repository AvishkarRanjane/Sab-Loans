const SESSION_KEY = 'sab_loanss_session_v1';

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function apiRequest(path, { method = 'GET', body, token, isFormData = false } = {}) {
  const session = getStoredSession();
  const authToken = token || session?.token || null;

  const headers = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const resp = await fetch(path, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await resp.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { success: resp.ok, message: text || resp.statusText };
  }

  if (!resp.ok || json?.success === false) {
    const err = new Error(json?.message || `Request failed (${resp.status})`);
    err.status = resp.status;
    err.code = json?.code;
    throw err;
  }

  return json;
}

export async function downloadEmiCsv({ principal, annualRate, tenureMonths }) {
  const resp = await fetch('/api/public/emi/export-csv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ principal, annualRate, tenureMonths }),
  });
  if (!resp.ok) {
    throw new Error('Failed to generate amortization CSV.');
  }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sab-loanss-emi-schedule-${principal}-${tenureMonths}m.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatINRCompact(amount) {
  const num = Number(amount || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return formatINR(num);
}

export function computeEmiLocal({ principal, annualRate, tenureMonths }) {
  const P = Math.max(1, Number(principal) || 1);
  const rAnnual = Math.max(0, Number(annualRate) || 0);
  const N = Math.max(1, Math.round(Number(tenureMonths) || 1));
  const r = rAnnual / 12 / 100;

  const emi = r === 0 ? P / N : (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);

  let balance = P;
  let totalInterest = 0;
  let totalPayment = 0;
  const schedule = [];
  const yearlyMap = new Map();

  for (let m = 1; m <= N; m += 1) {
    const opening = balance;
    const interest = r === 0 ? 0 : opening * r;
    let principalPart = emi - interest;
    let actualEmi = emi;

    if (m === N || principalPart > opening) {
      principalPart = opening;
      actualEmi = principalPart + interest;
    }

    const closing = Math.max(0, opening - principalPart);
    balance = closing;
    totalInterest += interest;
    totalPayment += actualEmi;

    const year = Math.ceil(m / 12);
    schedule.push({
      month: m,
      year,
      openingBalance: Math.round(opening),
      emi: Math.round(actualEmi),
      principalComponent: Math.round(principalPart),
      interestComponent: Math.round(interest),
      closingBalance: Math.round(closing),
    });

    const yr = yearlyMap.get(year) || {
      year,
      principalPaid: 0,
      interestPaid: 0,
      totalPaid: 0,
      closingBalance: 0,
    };
    yr.principalPaid += principalPart;
    yr.interestPaid += interest;
    yr.totalPaid += actualEmi;
    yr.closingBalance = closing;
    yearlyMap.set(year, yr);
  }

  return {
    principal: Math.round(P),
    annualRate: rAnnual,
    tenureMonths: N,
    monthlyEmi: Math.round(emi),
    totalInterest: Math.round(totalInterest),
    totalPayment: Math.round(totalPayment),
    principalPct: totalPayment > 0 ? Math.round((P / totalPayment) * 1000) / 10 : 100,
    interestPct: totalPayment > 0 ? Math.round((totalInterest / totalPayment) * 1000) / 10 : 0,
    schedule,
    yearlyBreakdown: Array.from(yearlyMap.values()).map((y) => ({
      year: y.year,
      principalPaid: Math.round(y.principalPaid),
      interestPaid: Math.round(y.interestPaid),
      totalPaid: Math.round(y.totalPaid),
      closingBalance: Math.round(y.closingBalance),
    })),
  };
}
