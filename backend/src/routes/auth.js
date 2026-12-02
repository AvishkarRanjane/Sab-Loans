const crypto = require('node:crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { getDb } = require('../db/database');
const { signToken, authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { isValidEmail, isValidPhone, isValidPan, normalizePhone, sanitizeText } = require('../utils/validators');

const router = express.Router();

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, otp_code_hash, otp_expires_at, ...safe } = user;
  return safe;
}

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

async function findCustomerByIdentifier(db, identifier) {
  if (isValidEmail(identifier)) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(identifier);
  }
  const phone10 = normalizePhone(identifier);
  if (!phone10) return null;
  return db
    .prepare(`
      SELECT * FROM users
      WHERE role = 'customer'
        AND (
          phone = ?
          OR substr(replace(replace(replace(phone, '+', ''), ' ', ''), '-', ''), -10) = ?
        )
    `)
    .get(phone10, phone10);
}

// POST /api/auth/register (Customer Registration)
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const rawPhone = sanitizeText(req.body?.phone, 20);
    const phone = normalizePhone(rawPhone);
    const password = String(req.body?.password || '');
    const city = sanitizeText(req.body?.city || '', 80);

    if (!name || !isValidEmail(email) || !isValidPhone(rawPhone) || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, 10+ digit phone, and password (min 6 chars) are required.',
      });
    }

    const db = getDb();
    const existingEmail = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    const existingPhone = await db.prepare("SELECT id FROM users WHERE phone = ? AND role = 'customer'").get(phone);
    if (existingPhone) {
      return res.status(409).json({ success: false, message: 'An account with this mobile number already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const info = await db
      .prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, credit_score, city)
        VALUES (?, ?, ?, ?, 'customer', 'active', 748, ?)
      `)
      .run(name, email, phone, passwordHash, city);

    const user = await db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    await db
      .prepare(`
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (?, 'Welcome to SAB Loanss', 'Your personal credit workspace is active. Compare 35+ lenders anytime.', 'success')
      `)
      .run(user.id);

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { token, user: sanitizeUser(user) },
    });
  })
);

// POST /api/auth/login (Customer Email + Password Login)
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const db = getDb();
    const user = await db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, 'customer');
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: `Account is ${user.status}.` });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Login successful.',
      data: { token, user: sanitizeUser(user) },
    });
  })
);

// POST /api/auth/otp/request
router.post(
  '/otp/request',
  asyncHandler(async (req, res) => {
    const identifier = sanitizeText(req.body?.identifier || req.body?.email || req.body?.phone, 150).toLowerCase();
    const name = sanitizeText(req.body?.name || 'SAB Customer', 120);

    if (!identifier || (!isValidEmail(identifier) && !isValidPhone(identifier))) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address or 10-digit mobile number.',
      });
    }

    const db = getDb();
    const isEmail = isValidEmail(identifier);
    const canonicalKey = isEmail ? identifier : normalizePhone(identifier);
    const user = await findCustomerByIdentifier(db, identifier);

    if (user && user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'OTP login is restricted to Customer accounts. Please use your Partner or Admin login.',
      });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await db
      .prepare(`
        INSERT INTO otp_challenges (identifier, channel, display_name, otp_hash, expires_at, attempts)
        VALUES (?, ?, ?, ?, ?, 0)
        ON CONFLICT(identifier) DO UPDATE SET
          channel = excluded.channel,
          display_name = excluded.display_name,
          otp_hash = excluded.otp_hash,
          expires_at = excluded.expires_at,
          attempts = 0,
          created_at = datetime('now')
      `)
      .run(canonicalKey, isEmail ? 'email' : 'phone', name || 'SAB Customer', otpHash, expiresAt);

    const responsePayload = {
      success: true,
      message: 'A 6-digit verification OTP has been generated (valid for 10 minutes).',
      data: {
        identifier: canonicalKey,
        expiresInSeconds: 600,
      },
    };

    if (env.ALLOW_DEMO_OTP_PREVIEW) {
      responsePayload.data.devOtpPreview = otp;
    }

    return res.json(responsePayload);
  })
);

// POST /api/auth/otp/verify
router.post(
  '/otp/verify',
  asyncHandler(async (req, res) => {
    const identifier = sanitizeText(req.body?.identifier || req.body?.email || req.body?.phone, 150).toLowerCase();
    const otp = sanitizeText(req.body?.otp, 10);

    if (!identifier || (!isValidEmail(identifier) && !isValidPhone(identifier)) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'Identifier and 6-digit numeric OTP are required.' });
    }

    const db = getDb();
    const isEmail = isValidEmail(identifier);
    const canonicalKey = isEmail ? identifier : normalizePhone(identifier);
    const challenge = await db.prepare('SELECT * FROM otp_challenges WHERE identifier = ?').get(canonicalKey);

    if (!challenge) {
      return res.status(400).json({ success: false, message: 'No active OTP found. Request a new code.' });
    }

    if (new Date(challenge.expires_at).getTime() < Date.now()) {
      await db.prepare('DELETE FROM otp_challenges WHERE id = ?').run(challenge.id);
      return res.status(400).json({ success: false, message: 'OTP has expired. Request a new code.' });
    }

    const providedHash = Buffer.from(hashOtp(otp), 'hex');
    const expectedHash = Buffer.from(challenge.otp_hash, 'hex');
    if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
      const nextAttempts = Number(challenge.attempts || 0) + 1;
      if (nextAttempts >= 5) {
        await db.prepare('DELETE FROM otp_challenges WHERE id = ?').run(challenge.id);
        return res.status(429).json({
          success: false,
          message: 'Too many failed OTP attempts. Please request a fresh verification code.',
        });
      }
      await db.prepare('UPDATE otp_challenges SET attempts = ? WHERE id = ?').run(nextAttempts, challenge.id);
      return res.status(401).json({ success: false, message: 'Incorrect 6-digit OTP.' });
    }

    await db.prepare('DELETE FROM otp_challenges WHERE id = ?').run(challenge.id);

    let user = await findCustomerByIdentifier(db, identifier);
    if (user && user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'OTP login is restricted to Customer accounts.',
      });
    }

    if (!user) {
      const fallbackEmail = isEmail ? canonicalKey : `user.${canonicalKey}@otp.sabloanss.local`;
      const fallbackPhone = isEmail ? '' : canonicalKey;
      const tempHash = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
      const info = await db
        .prepare(`
          INSERT INTO users (name, email, phone, password_hash, role, status, credit_score)
          VALUES (?, ?, ?, ?, 'customer', 'active', 740)
        `)
        .run(challenge.display_name || 'SAB Customer', fallbackEmail, fallbackPhone, tempHash);
      user = await db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      await db
        .prepare(`
          INSERT INTO notifications (user_id, title, message, type)
          VALUES (?, 'Welcome to SAB Loanss', 'Your mobile/email verified credit account is active.', 'success')
        `)
        .run(user.id);
    } else if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: `Account is ${user.status}.` });
    }

    const token = signToken(user);

    return res.json({
      success: true,
      message: 'OTP verified successfully.',
      data: { token, user: sanitizeUser(user) },
    });
  })
);

// POST /api/auth/google
router.post(
  '/google',
  asyncHandler(async (req, res) => {
    const { credential, demoGoogle } = req.body || {};
    let email = '';
    let name = '';
    let googleId = '';
    let mode = 'demo';

    try {
      if (credential && env.GOOGLE_CLIENT_ID) {
        const verifyResp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
        if (!verifyResp.ok) {
          return res.status(401).json({ success: false, message: 'Invalid Google Sign-In credential.' });
        }
        const payload = await verifyResp.json();
        if (payload.aud !== env.GOOGLE_CLIENT_ID || payload.email_verified !== 'true') {
          return res.status(401).json({ success: false, message: 'Google client verification failed.' });
        }
        email = String(payload.email).toLowerCase();
        name = payload.name || email.split('@')[0];
        googleId = payload.sub;
        mode = 'verified';
      } else if (demoGoogle && env.ALLOW_DEMO_OTP_PREVIEW && env.NODE_ENV !== 'production') {
        // Strictly bind sandbox login to an isolated demo account; never accept client-supplied email overrides
        email = 'google.demo@sabloanss.in';
        name = 'Arjun Mehta (Google Demo)';
        googleId = 'google-demo-sandbox-account';
      } else {
        return res.status(403).json({
          success: false,
          message: 'Google Sign-In requires a configured GOOGLE_CLIENT_ID in production.',
        });
      }

      const db = getDb();
      let user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (user && user.role !== 'customer') {
        return res.status(403).json({ success: false, message: 'Google Sign-In is available only for Customer accounts.' });
      }
      if (!user) {
        const randomPass = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
        const info = await db
          .prepare(`
            INSERT INTO users (name, email, phone, password_hash, role, google_id, status, credit_score)
            VALUES (?, ?, '', ?, 'customer', ?, 'active', 755)
          `)
          .run(name, email, randomPass, googleId);
        user = await db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      } else if (!user.google_id) {
        await db.prepare('UPDATE users SET google_id = ? WHERE id = ?').run(googleId, user.id);
        user = await db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
      }

      const token = signToken(user);
      return res.json({
        success: true,
        message: mode === 'verified' ? 'Signed in with Google.' : 'Signed in via local Google Sign-In sandbox.',
        data: { token, user: sanitizeUser(user), mode },
      });
    } catch {
      return res.status(500).json({ success: false, message: 'Google Sign-In failed.' });
    }
  })
);

// POST /api/auth/agent/register
router.post(
  '/agent/register',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const rawPhone = sanitizeText(req.body?.phone, 20);
    const phone = normalizePhone(rawPhone);
    const password = String(req.body?.password || '');
    const agencyName = sanitizeText(req.body?.agencyName || `${name} Financial Services`, 150);
    const panNumber = sanitizeText(req.body?.panNumber || '', 15).toUpperCase();
    const aadhaarLast4 = sanitizeText(req.body?.aadhaarLast4 || '', 4);
    const city = sanitizeText(req.body?.city || '', 80);
    const state = sanitizeText(req.body?.state || '', 80);
    const experienceYears = Math.max(0, Math.min(50, parseInt(req.body?.experienceYears, 10) || 0));
    const ifscCode = sanitizeText(req.body?.ifscCode || '', 20).toUpperCase();
    const bankAccountLast4 = sanitizeText(req.body?.bankAccountLast4 || '', 4);

    if (!name || !isValidEmail(email) || !isValidPhone(rawPhone) || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Full name, valid email, valid phone, and password (min 6 chars) are required.',
      });
    }
    if (panNumber && !isValidPan(panNumber)) {
      return res.status(400).json({ success: false, message: 'Invalid PAN format (expected e.g. ABCDE1234F).' });
    }

    const db = getDb();
    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const userInfo = await db
      .prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, pan_number, city)
        VALUES (?, ?, ?, ?, 'agent', 'pending', ?, ?)
      `)
      .run(name, email, phone, passwordHash, panNumber, city);
    const userId = Number(userInfo.lastInsertRowid);
    const agentCode = `SAB-AG-${1000 + userId}`;

    await db
      .prepare(`
        INSERT INTO agent_profiles (
          user_id, agent_code, agency_name, pan_number, aadhaar_last4, city, state,
          experience_years, bank_account_last4, ifsc_code, commission_rate, verification_notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1.25, 'Submitted via Partner Registration Portal')
      `)
      .run(userId, agentCode, agencyName, panNumber, aadhaarLast4, city, state, experienceYears, bankAccountLast4, ifscCode);

    return res.status(201).json({
      success: true,
      message: 'Partner registration submitted! An Agent Admin will verify your KYC within 24 hours.',
      data: {
        agentCode,
        status: 'pending',
        email,
      },
    });
  })
);

// POST /api/auth/agent/login
router.post(
  '/agent/login',
  asyncHandler(async (req, res) => {
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const db = getDb();
    const user = await db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, 'agent');
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid partner email or password.' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({
        success: false,
        code: 'AGENT_PENDING',
        message: 'Your Channel Partner account is pending Admin verification.',
      });
    }

    if (user.status === 'rejected' || user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        code: 'AGENT_REJECTED',
        message: `Your partner application status is ${user.status}. Please contact +91 9773848168.`,
      });
    }

    const profile = await db.prepare('SELECT * FROM agent_profiles WHERE user_id = ?').get(user.id);
    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Agent login successful.',
      data: { token, user: sanitizeUser(user), agentProfile: profile },
    });
  })
);

// POST /api/auth/admin/login
router.post(
  '/admin/login',
  asyncHandler(async (req, res) => {
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const password = String(req.body?.password || '');
    const requestedRole = sanitizeText(req.body?.role || '', 40);

    if (!isValidEmail(email) || !password || !['agent_admin', 'content_admin'].includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Valid admin email, password, and role (agent_admin or content_admin) are required.',
      });
    }

    const db = getDb();
    const user = await db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, requestedRole);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials for the selected role.' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Admin authentication successful.',
      data: { token, user: sanitizeUser(user) },
    });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    let agentProfile = null;
    if (req.user.role === 'agent') {
      agentProfile = await db.prepare('SELECT * FROM agent_profiles WHERE user_id = ?').get(req.user.id);
    }
    return res.json({
      success: true,
      data: {
        user: sanitizeUser(req.user),
        agentProfile,
      },
    });
  })
);

module.exports = router;
