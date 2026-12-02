const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateEmi, amortizationToCsv } = require('../src/utils/emi');

test('calculateEmi computes exact reducing balance EMI and zeroes closing balance', () => {
  const res = calculateEmi({ principal: 1000000, annualRate: 10.5, tenureMonths: 60 });
  assert.equal(res.principal, 1000000);
  assert.equal(res.tenureMonths, 60);
  assert.ok(Math.abs(res.monthlyEmi - 21493.9) < 0.25, `Unexpected EMI: ${res.monthlyEmi}`);
  assert.equal(res.schedule.length, 60);
  assert.equal(res.yearlyBreakdown.length, 5);
  assert.equal(res.schedule[res.schedule.length - 1].closingBalance, 0);
  assert.ok(res.totalPayment > res.principal);
});

test('calculateEmi handles 0% interest rate cleanly', () => {
  const res = calculateEmi({ principal: 120000, annualRate: 0, tenureMonths: 12 });
  assert.equal(res.monthlyEmi, 10000);
  assert.equal(res.totalInterest, 0);
  assert.equal(res.totalPayment, 120000);
  assert.equal(res.schedule[11].closingBalance, 0);
});

test('calculateEmi rejects invalid inputs', () => {
  assert.throws(() => calculateEmi({ principal: 0, annualRate: 10, tenureMonths: 12 }));
  assert.throws(() => calculateEmi({ principal: -500, annualRate: 10, tenureMonths: 12 }));
  assert.throws(() => calculateEmi({ principal: 100000, annualRate: -1, tenureMonths: 12 }));
  assert.throws(() => calculateEmi({ principal: 100000, annualRate: 10, tenureMonths: 0 }));
});

test('amortizationToCsv includes header summary and all monthly rows', () => {
  const res = calculateEmi({ principal: 100000, annualRate: 12, tenureMonths: 12 });
  const csv = amortizationToCsv(res);
  const lines = csv.split('\r\n');
  assert.ok(lines[0].includes('SAB Loanss'));
  assert.equal(lines.length, 5 + 12);
});
