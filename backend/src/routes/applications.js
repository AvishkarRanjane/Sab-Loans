const express = require('express');
const { getDb } = require('../db/database');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { calculateEmi, round2 } = require('../utils/emi');
const { resolveAppliedRate, validateLoanBounds, generateApplicationNumber, notifyUsers } = require('../utils/applicationHelpers');
const { isValidEmail, isValidPhone, isValidPan, normalizePhone, sanitizeText } = require('../utils/validators');

const router = express.Router();

// POST /api/applications
router.post(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const body = req.body || {};

    const loanSlug = sanitizeText(body.loanSlug || 'personal-loan', 80);
    const loan = await db.prepare('SELECT * FROM loan_categories WHERE slug = ? AND is_active = 1').get(loanSlug);
    if (!loan) {
      return res.status(400).json({ success: false, message: 'Invalid loan product selected.' });
    }

    const applicantName = sanitizeText(body.applicantName, 120);
    const applicantEmail = sanitizeText(body.applicantEmail, 150).toLowerCase();
    const rawPhone = sanitizeText(body.applicantPhone, 20);
    const applicantPhone = normalizePhone(rawPhone);
    const panNumber = sanitizeText(body.panNumber || '', 15).toUpperCase();
    const employmentType = sanitizeText(body.employmentType || 'Salaried', 50);
    const preferredBank = sanitizeText(body.preferredBank || 'Best Matched Lender', 120);
    const purpose = sanitizeText(body.purpose || '', 300);
    const monthlyIncome = Math.max(0, Number(body.monthlyIncome || 0));
    const requestedAmount = Number(body.requestedAmount || 0);
    const tenureMonths = Math.round(Number(body.tenureMonths || 36));
    const formDetails = body.formDetails && typeof body.formDetails === 'object' ? body.formDetails : {};

    if (!applicantName || !isValidEmail(applicantEmail) || !isValidPhone(rawPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Applicant full name, valid email, and 10+ digit phone number are required.',
      });
    }
    const rangeError = validateLoanBounds(loan, requestedAmount, tenureMonths);
    if (rangeError) {
      return res.status(400).json({ success: false, message: rangeError });
    }
    if (panNumber && !isValidPan(panNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PAN number format (expected e.g. ABCDE1234F).',
      });
    }

    const appliedRate = await resolveAppliedRate(db, loan, preferredBank);
    const emiSummary = calculateEmi({
      principal: requestedAmount,
      annualRate: appliedRate,
      tenureMonths,
    });

    const userId = req.user && req.user.role === 'customer' ? req.user.id : null;
    let agentId = null;
    let commissionAmount = 0;

    if (req.user && req.user.role === 'agent' && req.user.status === 'approved') {
      agentId = req.user.id;
      const ap = await db.prepare('SELECT commission_rate FROM agent_profiles WHERE user_id = ?').get(req.user.id);
      const rate = ap ? ap.commission_rate : 1.25;
      commissionAmount = round2((requestedAmount * rate) / 100);
    }

    const applicationNumber = await generateApplicationNumber(db);

    const info = await db
      .prepare(`
        INSERT INTO loan_applications (
          application_number, user_id, agent_id, loan_slug, loan_name, preferred_bank,
          applicant_name, applicant_email, applicant_phone, pan_number,
          employment_type, monthly_income, requested_amount, tenure_months, estimated_emi,
          purpose, form_details_json, status, commission_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `)
      .run(
        applicationNumber,
        userId,
        agentId,
        loan.slug,
        loan.name,
        preferredBank,
        applicantName,
        applicantEmail,
        applicantPhone,
        panNumber,
        employmentType,
        monthlyIncome,
        requestedAmount,
        tenureMonths,
        emiSummary.monthlyEmi,
        purpose,
        JSON.stringify(formDetails),
        commissionAmount
      );

    await notifyUsers(db, [userId, agentId], {
      title: `Application Received (${applicationNumber})`,
      message: `Your ${loan.name} request for ₹${requestedAmount.toLocaleString('en-IN')} (${preferredBank}) has been submitted for verification.`,
      type: 'info',
    });

    const created = await db.prepare('SELECT * FROM loan_applications WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      success: true,
      message: 'Loan application submitted successfully!',
      data: {
        ...created,
        form_details: formDetails,
      },
    });
  })
);

// GET /api/applications/track/:applicationNumber
router.get(
  '/track/:applicationNumber',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const appNo = sanitizeText(req.params.applicationNumber, 60).toUpperCase();
    const row = await db
      .prepare(`
        SELECT application_number, loan_slug, loan_name, preferred_bank, applicant_name,
               requested_amount, tenure_months, estimated_emi, status, admin_remarks, created_at, updated_at
        FROM loan_applications
        WHERE UPPER(application_number) = ?
      `)
      .get(appNo);

    if (!row) {
      return res.status(404).json({ success: false, message: 'No application found with that tracking ID.' });
    }

    return res.json({ success: true, data: row });
  })
);

module.exports = router;
