const crypto = require('node:crypto');

/**
 * Shared helpers for validating loan application inputs, resolving lender rates,
 * generating tracking numbers, and broadcasting user/agent notifications.
 */

async function resolveAppliedRate(db, loan, preferredBank) {
  if (!preferredBank || preferredBank === 'Best Matched Lender') {
    return loan.min_rate;
  }
  const offer = await db
    .prepare(
      'SELECT interest_rate_min FROM bank_offers WHERE loan_slug = ? AND is_visible = 1 AND LOWER(bank_name) = LOWER(?)'
    )
    .get(loan.slug, preferredBank);
  return offer ? offer.interest_rate_min : loan.min_rate;
}

function validateLoanBounds(loan, requestedAmount, tenureMonths) {
  const minAmt = Number(loan.min_amount || 5000);
  const maxAmt = Number(loan.max_amount || 500000000);
  const maxTenure = Number(loan.max_tenure_months || 360);

  if (!Number.isFinite(requestedAmount) || requestedAmount < minAmt || requestedAmount > maxAmt) {
    return `Requested amount for ${loan.name} must be between ₹${minAmt.toLocaleString('en-IN')} and ₹${maxAmt.toLocaleString('en-IN')}.`;
  }
  if (!Number.isFinite(tenureMonths) || tenureMonths < 3 || tenureMonths > maxTenure) {
    return `Loan tenure for ${loan.name} must be between 3 and ${maxTenure} months.`;
  }
  return null;
}

async function generateApplicationNumber(db) {
  const suffix = crypto.randomInt(1000, 9999);
  const row = await db.prepare('SELECT COUNT(*) AS c FROM loan_applications').get();
  const count = Number(row?.c || 0) + 1001;
  return `SAB-2026-${count}-${suffix}`;
}

async function notifyUsers(db, userIds, { title, message, type = 'info' }) {
  const uniqueIds = [...new Set((userIds || []).filter((id) => Number.isInteger(Number(id)) && Number(id) > 0))];
  if (uniqueIds.length === 0) return;

  const stmt = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, ?, ?, ?)
  `);
  for (const uid of uniqueIds) {
    await stmt.run(uid, title, message, type);
  }
}

module.exports = {
  resolveAppliedRate,
  validateLoanBounds,
  generateApplicationNumber,
  notifyUsers,
};
