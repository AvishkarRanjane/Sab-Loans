const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDb } = require('../db/database');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

async function authenticate(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication token required.' });
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const db = getDb();
    const user = await db
      .prepare(
        'SELECT id, name, email, phone, role, status, credit_score, pan_number, monthly_income, employment_type, city, created_at FROM users WHERE id = ?'
      )
      .get(decoded.sub);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }
    if (user.status === 'suspended' || user.status === 'rejected') {
      return res.status(403).json({ success: false, message: `Account is ${user.status}. Contact support.` });
    }
    if (user.role === 'agent' && user.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Agent account is pending admin verification.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' || err.name === 'NotBeforeError')) {
      return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
    }
    return next(err);
  }
}

async function optionalAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const db = getDb();
    const user = await db
      .prepare('SELECT id, name, email, phone, role, status FROM users WHERE id = ?')
      .get(decoded.sub);
    req.user = user && user.status !== 'suspended' && user.status !== 'rejected' ? user : null;
  } catch {
    req.user = null;
  }
  return next();
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    return next();
  };
}

module.exports = {
  signToken,
  authenticate,
  optionalAuth,
  requireRoles,
};
