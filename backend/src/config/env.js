const path = require('node:path');
const crypto = require('node:crypto');

// Load .env if present (Node 24 dotenv compatibility)
try {
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
} catch {
  // ignore if dotenv missing or no .env
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const IS_VERCEL = Boolean(process.env.VERCEL);

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProd) {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  jwtSecret = crypto.createHash('sha256').update('sab-loanss-dev-secret-2026').digest('hex');
}

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => (host.startsWith('http') ? host : `https://${host}`));

const corsOrigins = [
  ...new Set([
    ...(
      process.env.CORS_ORIGIN ||
      'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000,http://127.0.0.1:5000'
    )
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    ...vercelOrigins,
  ]),
];

module.exports = {
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV,
  isProd,
  IS_VERCEL,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGINS: corsOrigins,
  TURSO_DATABASE_URL: String(process.env.TURSO_DATABASE_URL || '').trim(),
  TURSO_AUTH_TOKEN: String(process.env.TURSO_AUTH_TOKEN || '').trim(),
  BLOB_READ_WRITE_TOKEN: String(process.env.BLOB_READ_WRITE_TOKEN || '').trim(),
  DB_PATH: process.env.DB_PATH
    ? path.resolve(process.cwd(), process.env.DB_PATH)
    : IS_VERCEL
    ? '/tmp/sabloanss.db'
    : path.resolve(__dirname, '../../data/sabloanss.db'),
  UPLOAD_DIR: IS_VERCEL ? '/tmp/uploads' : path.resolve(__dirname, '../../uploads'),
  FRONTEND_DIST_DIR: path.resolve(__dirname, '../../../frontend/dist'),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  ALLOW_DEMO_OTP_PREVIEW:
    process.env.ALLOW_DEMO_OTP_PREVIEW !== undefined
      ? process.env.ALLOW_DEMO_OTP_PREVIEW === 'true'
      : !isProd,
};
