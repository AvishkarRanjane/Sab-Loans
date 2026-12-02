const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { parsePositiveInt, sanitizeText } = require('../utils/validators');

const router = express.Router();

router.use(authenticate, requireRoles('agent_admin'));

// GET /api/admin/agent-admin/overview
router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const statusFilter = sanitizeText(req.query.status || 'all', 30).toLowerCase();
    const search = sanitizeText(req.query.search || '', 100).toLowerCase();

    const allAgents = await db
      .prepare(`
        SELECT u.id, u.name, u.email, u.phone, u.status, u.pan_number, u.city, u.created_at,
               ap.agent_code, ap.agency_name, ap.state, ap.experience_years,
               ap.commission_rate, ap.total_earnings, ap.verification_notes, ap.verified_at,
               (SELECT COUNT(*) FROM loan_applications la WHERE la.agent_id = u.id) AS referrals_count,
               (SELECT COUNT(*) FROM chat_messages cm WHERE cm.agent_user_id = u.id AND cm.sender_role = 'agent' AND cm.is_read = 0) AS unread_messages
        FROM users u
        LEFT JOIN agent_profiles ap ON ap.user_id = u.id
        WHERE u.role = 'agent'
        ORDER BY CASE WHEN u.status = 'pending' THEN 0 ELSE 1 END, u.created_at DESC
      `)
      .all();

    const filteredAgents = allAgents.filter((a) => {
      const statusOk = !statusFilter || statusFilter === 'all' || a.status === statusFilter;
      const searchOk =
        !search ||
        a.name.toLowerCase().includes(search) ||
        a.email.toLowerCase().includes(search) ||
        (a.agent_code || '').toLowerCase().includes(search) ||
        (a.agency_name || '').toLowerCase().includes(search) ||
        (a.city || '').toLowerCase().includes(search);
      return statusOk && searchOk;
    });

    return res.json({
      success: true,
      data: {
        agents: filteredAgents,
        stats: {
          totalAgents: allAgents.length,
          pendingAgents: allAgents.filter((a) => a.status === 'pending').length,
          approvedAgents: allAgents.filter((a) => a.status === 'approved').length,
          rejectedAgents: allAgents.filter((a) => a.status === 'rejected').length,
          unreadChats: allAgents.reduce((s, a) => s + Number(a.unread_messages || 0), 0),
        },
      },
    });
  })
);

// PATCH /api/admin/agent-admin/agents/:id/status
router.patch(
  '/agents/:id/status',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const agentUserId = parsePositiveInt(req.params.id);
    if (!agentUserId) {
      return res.status(400).json({ success: false, message: 'Invalid agent ID.' });
    }
    const status = sanitizeText(req.body?.status, 30);
    const verificationNotes = sanitizeText(req.body?.verificationNotes || '', 500);
    const commissionRate =
      req.body?.commissionRate !== undefined ? Math.max(0.1, Math.min(10, Number(req.body.commissionRate))) : null;

    if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid agent status.' });
    }

    const agent = await db.prepare("SELECT * FROM users WHERE id = ? AND role = 'agent'").get(agentUserId);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent user not found.' });
    }

    await db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, agentUserId);

    if (commissionRate !== null && Number.isFinite(commissionRate)) {
      await db
        .prepare(`
          UPDATE agent_profiles
          SET verification_notes = ?, commission_rate = ?, verified_by = ?, verified_at = datetime('now')
          WHERE user_id = ?
        `)
        .run(verificationNotes || `Status updated to ${status}`, commissionRate, req.user.id, agentUserId);
    } else {
      await db
        .prepare(`
          UPDATE agent_profiles
          SET verification_notes = ?, verified_by = ?, verified_at = datetime('now')
          WHERE user_id = ?
        `)
        .run(verificationNotes || `Status updated to ${status}`, req.user.id, agentUserId);
    }

    await db
      .prepare(`
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (?, ?, ?, ?)
      `)
      .run(
        agentUserId,
        `Partner Verification Update: ${status.toUpperCase()}`,
        verificationNotes || `Your SAB Loanss Channel Partner account has been marked ${status}.`,
        status === 'approved' ? 'success' : 'warning'
      );

    const updated = await db
      .prepare(`
        SELECT u.id, u.name, u.email, u.phone, u.status, u.city,
               ap.agent_code, ap.agency_name, ap.commission_rate, ap.verification_notes, ap.verified_at
        FROM users u
        LEFT JOIN agent_profiles ap ON ap.user_id = u.id
        WHERE u.id = ?
      `)
      .get(agentUserId);

    return res.json({
      success: true,
      message: `Agent status updated to ${status}.`,
      data: updated,
    });
  })
);

// GET /api/admin/agent-admin/chats
router.get(
  '/chats',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const threads = await db
      .prepare(`
        SELECT u.id AS agent_user_id, u.name, u.email, u.status, ap.agent_code, ap.agency_name,
               (SELECT message_text FROM chat_messages cm WHERE cm.agent_user_id = u.id ORDER BY cm.id DESC LIMIT 1) AS last_message,
               (SELECT created_at FROM chat_messages cm WHERE cm.agent_user_id = u.id ORDER BY cm.id DESC LIMIT 1) AS last_activity,
               (SELECT COUNT(*) FROM chat_messages cm WHERE cm.agent_user_id = u.id AND cm.sender_role = 'agent' AND cm.is_read = 0) AS unread_count
        FROM users u
        LEFT JOIN agent_profiles ap ON ap.user_id = u.id
        WHERE u.role = 'agent' AND u.status = 'approved'
        ORDER BY last_activity DESC NULLS LAST, u.name ASC
      `)
      .all();

    return res.json({ success: true, data: threads });
  })
);

// GET /api/admin/agent-admin/chats/:agentUserId
router.get(
  '/chats/:agentUserId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const agentUserId = parsePositiveInt(req.params.agentUserId);
    if (!agentUserId) {
      return res.status(400).json({ success: false, message: 'Invalid agent ID.' });
    }
    const agent = await db.prepare("SELECT id, name, email, status FROM users WHERE id = ? AND role = 'agent'").get(agentUserId);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found.' });
    }

    await db.prepare("UPDATE chat_messages SET is_read = 1 WHERE agent_user_id = ? AND sender_role = 'agent'").run(agentUserId);

    const messages = await db
      .prepare(`
        SELECT cm.*, u.name AS sender_name
        FROM chat_messages cm
        JOIN users u ON u.id = cm.sender_user_id
        WHERE cm.agent_user_id = ?
        ORDER BY cm.created_at ASC, cm.id ASC
      `)
      .all(agentUserId);

    return res.json({ success: true, data: { agent, messages } });
  })
);

// POST /api/admin/agent-admin/chats/:agentUserId
router.post(
  '/chats/:agentUserId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const agentUserId = parsePositiveInt(req.params.agentUserId);
    if (!agentUserId) {
      return res.status(400).json({ success: false, message: 'Invalid agent ID.' });
    }
    const text = sanitizeText(req.body?.message, 1500);

    if (!text) {
      return res.status(400).json({ success: false, message: 'Reply message cannot be empty.' });
    }

    const agent = await db.prepare("SELECT id FROM users WHERE id = ? AND role = 'agent'").get(agentUserId);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found.' });
    }

    const info = await db
      .prepare(`
        INSERT INTO chat_messages (agent_user_id, sender_user_id, sender_role, message_text, is_read)
        VALUES (?, ?, 'agent_admin', ?, 0)
      `)
      .run(agentUserId, req.user.id, text);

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
