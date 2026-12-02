/**
 * Precision EMI & Amortization Engine
 * Supports standard reducing-balance EMI and zero-interest edge cases.
 */

function calculateEmi({ principal, annualRate, tenureMonths }) {
  const P = Number(principal);
  const rAnnual = Number(annualRate);
  const N = Math.round(Number(tenureMonths));

  if (!Number.isFinite(P) || P <= 0) {
    throw new Error('Principal amount must be a positive number.');
  }
  if (!Number.isFinite(rAnnual) || rAnnual < 0 || rAnnual > 60) {
    throw new Error('Annual interest rate must be between 0% and 60%.');
  }
  if (!Number.isFinite(N) || N < 1 || N > 600) {
    throw new Error('Tenure must be between 1 and 600 months.');
  }

  const monthlyRate = rAnnual / 12 / 100;
  let emi = 0;

  if (monthlyRate === 0) {
    emi = P / N;
  } else {
    const factor = Math.pow(1 + monthlyRate, N);
    emi = (P * monthlyRate * factor) / (factor - 1);
  }

  let balance = P;
  let totalInterest = 0;
  let totalPayment = 0;
  const schedule = [];
  const yearlyMap = new Map();

  for (let month = 1; month <= N; month += 1) {
    const openingBalance = balance;
    const interest = monthlyRate === 0 ? 0 : openingBalance * monthlyRate;
    let principalComponent = emi - interest;
    let actualEmi = emi;

    if (month === N || principalComponent > openingBalance) {
      principalComponent = openingBalance;
      actualEmi = principalComponent + interest;
    }

    const closingBalance = Math.max(0, openingBalance - principalComponent);
    balance = closingBalance;
    totalInterest += interest;
    totalPayment += actualEmi;

    const year = Math.ceil(month / 12);
    schedule.push({
      month,
      year,
      openingBalance: round2(openingBalance),
      emi: round2(actualEmi),
      principalComponent: round2(principalComponent),
      interestComponent: round2(interest),
      closingBalance: round2(closingBalance),
    });

    const yr = yearlyMap.get(year) || {
      year,
      principalPaid: 0,
      interestPaid: 0,
      totalPaid: 0,
      closingBalance: 0,
    };
    yr.principalPaid += principalComponent;
    yr.interestPaid += interest;
    yr.totalPaid += actualEmi;
    yr.closingBalance = closingBalance;
    yearlyMap.set(year, yr);
  }

  const yearlyBreakdown = Array.from(yearlyMap.values()).map((row) => ({
    year: row.year,
    principalPaid: round2(row.principalPaid),
    interestPaid: round2(row.interestPaid),
    totalPaid: round2(row.totalPaid),
    closingBalance: round2(row.closingBalance),
  }));

  return {
    principal: round2(P),
    annualRate: round2(rAnnual),
    tenureMonths: N,
    monthlyEmi: round2(emi),
    totalInterest: round2(totalInterest),
    totalPayment: round2(totalPayment),
    principalRatioPct: totalPayment > 0 ? round2((P / totalPayment) * 100) : 100,
    interestRatioPct: totalPayment > 0 ? round2((totalInterest / totalPayment) * 100) : 0,
    schedule,
    yearlyBreakdown,
  };
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function sanitizeCsvCell(val) {
  const str = String(val ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function amortizationToCsv(result) {
  const lines = [
    `SAB Loanss - Universal EMI Amortization Schedule`,
    `Principal (INR),${result.principal},Annual Rate (%),${result.annualRate},Tenure (Months),${result.tenureMonths},Monthly EMI (INR),${result.monthlyEmi}`,
    `Total Interest (INR),${result.totalInterest},Total Payable (INR),${result.totalPayment}`,
    '',
    'Month,Year,Opening Balance (INR),EMI (INR),Principal (INR),Interest (INR),Closing Balance (INR)',
  ];

  for (const row of result.schedule) {
    lines.push(
      [
        row.month,
        row.year,
        row.openingBalance,
        row.emi,
        row.principalComponent,
        row.interestComponent,
        row.closingBalance,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  }

  return lines.join('\r\n');
}

module.exports = {
  calculateEmi,
  amortizationToCsv,
  round2,
};
