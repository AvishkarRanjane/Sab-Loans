const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { isValidPhone, isValidPan, normalizePhone, parsePositiveInt, sanitizeText } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, requireRoles('customer'));

// GET /api/customer/dashboard
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rawApps = await db
      .prepare(`
        SELECT * FROM loan_applications
        WHERE user_id = ? OR LOWER(applicant_email) = LOWER(?)
        ORDER BY created_at DESC, id DESC
      `)
      .all(req.user.id, req.user.email);

    const applications = rawApps.map((a) => ({
      ...a,
      form_details: safeJson(a.form_details_json, {}),
    }));

    const rawNotifications = await db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 20')
      .all(req.user.id);

    const notifications = rawNotifications.map((n) => ({ ...n, is_read: Boolean(n.is_read) }));
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return res.json({
      success: true,
      data: {
        profile: req.user,
        applications,
        notifications,
        unreadCount,
        stats: {
          totalApplications: applications.length,
          approvedCount: applications.filter((a) => a.status === 'approved' || a.status === 'disbursed').length,
          pendingCount: applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length,
          totalRequested: applications.reduce((sum, a) => sum + Number(a.requested_amount || 0), 0),
        },
      },
    });
  })
);

// PUT /api/customer/profile
router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const name = sanitizeText(req.body?.name || req.user.name, 120);
    const rawPhone = sanitizeText(req.body?.phone ?? req.user.phone, 20);
    const phone = rawPhone ? normalizePhone(rawPhone) : '';
    const panNumber = sanitizeText(req.body?.pan_number ?? req.user.pan_number, 15).toUpperCase();
    const city = sanitizeText(req.body?.city ?? req.user.city, 80);
    const employmentType = sanitizeText(req.body?.employment_type ?? req.user.employment_type, 50);
    const monthlyIncome = Math.max(0, Number(req.body?.monthly_income ?? req.user.monthly_income ?? 0));

    if (!name || (rawPhone && !isValidPhone(rawPhone))) {
      return res.status(400).json({ success: false, message: 'Valid name and phone number are required.' });
    }
    if (panNumber && !isValidPan(panNumber)) {
      return res.status(400).json({ success: false, message: 'Invalid PAN format.' });
    }

    await db
      .prepare(`
        UPDATE users
        SET name = ?, phone = ?, pan_number = ?, city = ?, employment_type = ?, monthly_income = ?, updated_at = datetime('now')
        WHERE id = ?
      `)
      .run(name, phone, panNumber, city, employmentType, monthlyIncome, req.user.id);

    const updated = await db
      .prepare(
        'SELECT id, name, email, phone, role, status, credit_score, pan_number, monthly_income, employment_type, city, created_at FROM users WHERE id = ?'
      )
      .get(req.user.id);

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: updated,
    });
  })
);

// GET /api/customer/applications
router.get(
  '/applications',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const apps = await db
      .prepare(`
        SELECT * FROM loan_applications
        WHERE user_id = ? OR LOWER(applicant_email) = LOWER(?)
        ORDER BY created_at DESC, id DESC
      `)
      .all(req.user.id, req.user.email);

    return res.json({ success: true, data: apps });
  })
);

// PATCH /api/customer/notifications/read-all
router.patch(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  })
);

// PATCH /api/customer/notifications/:id/read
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

function safeJson(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

module.exports = router;
