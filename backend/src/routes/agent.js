const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { calculateEmi, round2 } = require('../utils/emi');
const { resolveAppliedRate, validateLoanBounds, generateApplicationNumber, notifyUsers } = require('../utils/applicationHelpers');
const { isValidEmail, isValidPhone, isValidPan, normalizePhone, parsePositiveInt, sanitizeText } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, requireRoles('agent'));

// GET /api/agent/dashboard
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const statusFilter = sanitizeText(req.query.status || 'all', 30).toLowerCase();
    const search = sanitizeText(req.query.search || '', 100).toLowerCase();

    const agentProfile = await db.prepare('SELECT * FROM agent_profiles WHERE user_id = ?').get(req.user.id);
    const allReferrals = await db
      .prepare('SELECT * FROM loan_applications WHERE agent_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.user.id);

    const referrals = allReferrals.filter((r) => {
      const statusOk = !statusFilter || statusFilter === 'all' || r.status === statusFilter;
      const searchOk =
        !search ||
        r.applicant_name.toLowerCase().includes(search) ||
        r.application_number.toLowerCase().includes(search) ||
        r.loan_name.toLowerCase().includes(search) ||
        r.applicant_phone.toLowerCase().includes(search);
      return statusOk && searchOk;
    });

    const disbursedEarnings = allReferrals
      .filter((r) => r.status === 'disbursed')
      .reduce((sum, r) => sum + Number(r.commission_amount || 0), 0);

    const pipelineCommission = allReferrals
      .filter((r) => r.status === 'pending' || r.status === 'under_review' || r.status === 'approved')
      .reduce((sum, r) => sum + Number(r.commission_amount || 0), 0);

    const unreadChatRow = await db
      .prepare("SELECT COUNT(*) AS cnt FROM chat_messages WHERE agent_user_id = ? AND sender_role = 'agent_admin' AND is_read = 0")
      .get(req.user.id);
    const unreadChatCount = Number(unreadChatRow?.cnt || 0);

    const rawNotifications = await db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 15')
      .all(req.user.id);
    const notifications = rawNotifications.map((n) => ({ ...n, is_read: Boolean(n.is_read) }));

    return res.json({
      success: true,
      data: {
        agent: req.user,
        agentProfile,
        referrals,
        notifications,
        unreadNotificationCount: notifications.filter((n) => !n.is_read).length,
        unreadChatCount,
        stats: {
          totalReferrals: allReferrals.length,
          pendingCount: allReferrals.filter((r) => r.status === 'pending' || r.status === 'under_review').length,
          approvedCount: allReferrals.filter((r) => r.status === 'approved' || r.status === 'disbursed').length,
          disbursedCount: allReferrals.filter((r) => r.status === 'disbursed').length,
          totalEarnings: round2(disbursedEarnings),
          pipelineCommission: round2(pipelineCommission),
        },
      },
    });
  })
);

// PATCH /api/agent/notifications/read-all
router.patch(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
    return res.json({ success: true, message: 'All partner notifications marked as read.' });
  })
);

// PATCH /api/agent/notifications/:id/read
router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    const info = await db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({ success: true, message: 'Notification marked as read.' });
  })
);

// POST /api/agent/referrals
router.post(
  '/referrals',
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
    const purpose = sanitizeText(body.purpose || 'Agent Referral Lead', 300);
    const monthlyIncome = Math.max(0, Number(body.monthlyIncome || 0));
    const requestedAmount = Number(body.requestedAmount || 0);
    const tenureMonths = Math.round(Number(body.tenureMonths || 36));

    if (!applicantName || !isValidEmail(applicantEmail) || !isValidPhone(rawPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Client full name, valid email, and phone number are required.',
      });
    }
    if (panNumber && !isValidPan(panNumber)) {
      return res.status(400).json({ success: false, message: 'Invalid PAN format (expected e.g. ABCDE1234F).' });
    }
    const rangeError = validateLoanBounds(loan, requestedAmount, tenureMonths);
    if (rangeError) {
      return res.status(400).json({ success: false, message: rangeError });
    }

    const profile = await db.prepare('SELECT commission_rate FROM agent_profiles WHERE user_id = ?').get(req.user.id);
    const commissionRate = profile ? profile.commission_rate : 1.25;
    const commissionAmount = round2((requestedAmount * commissionRate) / 100);
    const appliedRate = await resolveAppliedRate(db, loan, preferredBank);
    const emiSummary = calculateEmi({
      principal: requestedAmount,
      annualRate: appliedRate,
      tenureMonths,
    });

    const applicationNumber = await generateApplicationNumber(db);

    const info = await db
      .prepare(`
        INSERT INTO loan_applications (
          application_number, user_id, agent_id, loan_slug, loan_name, preferred_bank,
          applicant_name, applicant_email, applicant_phone, pan_number,
          employment_type, monthly_income, requested_amount, tenure_months, estimated_emi,
          purpose, form_details_json, status, commission_amount
        ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `)
      .run(
        applicationNumber,
        req.user.id,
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
        JSON.stringify({ referredByAgentId: req.user.id, notes: sanitizeText(body.notes || '', 400) }),
        commissionAmount
      );

    await notifyUsers(db, [req.user.id], {
      title: `Referral Logged (${applicationNumber})`,
      message: `Referral for ${applicantName} (${loan.name}, ₹${requestedAmount.toLocaleString('en-IN')}) submitted cleanly.`,
      type: 'info',
    });

    const referral = await db.prepare('SELECT * FROM loan_applications WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      success: true,
      message: 'Client referral submitted successfully!',
      data: referral,
    });
  })
);

// GET /api/agent/chat
router.get(
  '/chat',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.prepare("UPDATE chat_messages SET is_read = 1 WHERE agent_user_id = ? AND sender_role = 'agent_admin'").run(
      req.user.id
    );
    const messages = await db
      .prepare(`
        SELECT cm.*, u.name AS sender_name
        FROM chat_messages cm
        JOIN users u ON u.id = cm.sender_user_id
        WHERE cm.agent_user_id = ?
        ORDER BY cm.created_at ASC, cm.id ASC
      `)
      .all(req.user.id);

    return res.json({ success: true, data: messages });
  })
);

// POST /api/agent/chat
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const text = sanitizeText(req.body?.message, 1500);
    if (!text) {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty.' });
    }
    const db = getDb();
    const info = await db
      .prepare(`
        INSERT INTO chat_messages (agent_user_id, sender_user_id, sender_role, message_text, is_read)
        VALUES (?, ?, 'agent', ?, 0)
      `)
      .run(req.user.id, req.user.id, text);

    const created = await db
      .prepare(`
        SELECT cm.*, u.name AS sender_name
        FROM chat_messages cm
        JOIN users u ON u.id = cm.sender_user_id
        WHERE cm.id = ?
      `)
      .get(info.lastInsertRowid);

    return res.status(201).json({ success: true, data: created });
  })
);

module.exports = router;
