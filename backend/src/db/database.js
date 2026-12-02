const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createClient } = require('@libsql/client/http');

let dbInstance = null;
let initPromise = null;

function normalizeArg(value) {
  if (value === undefined) return null;
  if (typeof value === 'bigint') return Number(value);
  return value;
}

function normalizeArgs(args) {
  return args.map(normalizeArg);
}

function normalizeCellValue(value) {
  return typeof value === 'bigint' ? Number(value) : value;
}

function rowToObject(columns, row) {
  const obj = {};
  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    const val = row[i] !== undefined ? row[i] : row[col];
    obj[col] = normalizeCellValue(val);
  }
  return obj;
}

function createLocalAdapter(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    isRemote: false,
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        get: async (...args) => stmt.get(...normalizeArgs(args)),
        all: async (...args) => stmt.all(...normalizeArgs(args)),
        run: async (...args) => {
          const info = stmt.run(...normalizeArgs(args));
          return {
            lastInsertRowid: info.lastInsertRowid != null ? Number(info.lastInsertRowid) : 0,
            changes: info.changes ?? 0,
          };
        },
      };
    },
    exec: async (sql) => {
      db.exec(sql);
    },
    batch: async (statements) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const item of statements) {
          db.prepare(item.sql).run(...normalizeArgs(item.args || []));
        }
        db.exec('COMMIT');
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {
          // Ignore rollback error if transaction already aborted
        }
        throw err;
      }
    },
    close: () => {
      db.close();
    },
  };
}

function createTursoAdapter(url, authToken) {
  const client = createClient({
    url,
    authToken: authToken || undefined,
  });

  return {
    isRemote: true,
    prepare(sql) {
      return {
        get: async (...args) => {
          const rs = await client.execute({ sql, args: normalizeArgs(args) });
          return rs.rows[0] ? rowToObject(rs.columns, rs.rows[0]) : undefined;
        },
        all: async (...args) => {
          const rs = await client.execute({ sql, args: normalizeArgs(args) });
          return rs.rows.map((row) => rowToObject(rs.columns, row));
        },
        run: async (...args) => {
          const rs = await client.execute({ sql, args: normalizeArgs(args) });
          return {
            lastInsertRowid: rs.lastInsertRowid != null ? Number(rs.lastInsertRowid) : 0,
            changes: rs.rowsAffected ?? 0,
          };
        },
      };
    },
    exec: async (sql) => {
      await client.executeMultiple(sql);
    },
    batch: async (statements) => {
      await client.batch(
        statements.map((item) => ({
          sql: item.sql,
          args: normalizeArgs(item.args || []),
        })),
        'write'
      );
    },
    close: () => client.close(),
  };
}

async function createSchema(db) {
  const existing = await db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='otp_challenges'")
    .get();
  if (existing) return;

  await db.exec(`

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','agent','agent_admin','content_admin')),
      google_id TEXT DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending','approved','rejected','suspended')),
      credit_score INTEGER NOT NULL DEFAULT 748,
      pan_number TEXT DEFAULT '',
      monthly_income REAL DEFAULT 0,
      employment_type TEXT DEFAULT 'Salaried',
      city TEXT DEFAULT '',
      otp_code_hash TEXT DEFAULT NULL,
      otp_expires_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS agent_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      agent_code TEXT NOT NULL UNIQUE,
      agency_name TEXT DEFAULT '',
      pan_number TEXT DEFAULT '',
      aadhaar_last4 TEXT DEFAULT '',
      city TEXT DEFAULT '',
      state TEXT DEFAULT '',
      experience_years INTEGER DEFAULT 0,
      bank_account_last4 TEXT DEFAULT '',
      ifsc_code TEXT DEFAULT '',
      commission_rate REAL NOT NULL DEFAULT 1.25,
      total_earnings REAL NOT NULL DEFAULT 0,
      verification_notes TEXT DEFAULT '',
      verified_by INTEGER DEFAULT NULL,
      verified_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS loan_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      short_tag TEXT NOT NULL DEFAULT '',
      badge TEXT NOT NULL DEFAULT '',
      theme_key TEXT NOT NULL DEFAULT 'blue',
      has_wizard INTEGER NOT NULL DEFAULT 1,
      min_rate REAL NOT NULL,
      max_rate REAL NOT NULL,
      min_amount REAL NOT NULL,
      max_amount REAL NOT NULL,
      max_tenure_months INTEGER NOT NULL,
      processing_fee_text TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      eligibility_salaried_json TEXT NOT NULL DEFAULT '[]',
      eligibility_self_employed_json TEXT NOT NULL DEFAULT '[]',
      documents_json TEXT NOT NULL DEFAULT '[]',
      features_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bank_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_slug TEXT NOT NULL,
      bank_name TEXT NOT NULL,
      bank_code TEXT NOT NULL DEFAULT '',
      logo_color TEXT NOT NULL DEFAULT '#1e40af',
      interest_rate_min REAL NOT NULL,
      interest_rate_max REAL NOT NULL,
      processing_fee TEXT NOT NULL,
      max_tenure_years INTEGER NOT NULL DEFAULT 5,
      min_loan_amount REAL NOT NULL DEFAULT 50000,
      max_loan_amount REAL NOT NULL DEFAULT 5000000,
      approval_time TEXT NOT NULL DEFAULT '24-48 Hours',
      special_offers TEXT NOT NULL DEFAULT '',
      rating REAL NOT NULL DEFAULT 4.6,
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (loan_slug) REFERENCES loan_categories(slug) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS loan_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_number TEXT NOT NULL UNIQUE,
      user_id INTEGER DEFAULT NULL,
      agent_id INTEGER DEFAULT NULL,
      loan_slug TEXT NOT NULL,
      loan_name TEXT NOT NULL,
      preferred_bank TEXT DEFAULT 'Best Matched Lender',
      applicant_name TEXT NOT NULL,
      applicant_email TEXT NOT NULL,
      applicant_phone TEXT NOT NULL,
      pan_number TEXT DEFAULT '',
      employment_type TEXT NOT NULL DEFAULT 'Salaried',
      monthly_income REAL NOT NULL DEFAULT 0,
      requested_amount REAL NOT NULL,
      tenure_months INTEGER NOT NULL,
      estimated_emi REAL NOT NULL DEFAULT 0,
      purpose TEXT DEFAULT '',
      form_details_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','under_review','approved','disbursed','rejected')),
      admin_remarks TEXT DEFAULT '',
      commission_amount REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      cta_text TEXT NOT NULL DEFAULT 'Explore Now',
      cta_link TEXT NOT NULL DEFAULT '/apply/personal-loan',
      badge_text TEXT NOT NULL DEFAULT '',
      slide_theme TEXT NOT NULL DEFAULT 'slide-bg-0',
      media_url TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Personal Finance',
      author_name TEXT NOT NULL DEFAULT 'SAB Advisory Desk',
      author_role TEXT NOT NULL DEFAULT 'Credit Strategist',
      read_time TEXT NOT NULL DEFAULT '5 min read',
      cover_image TEXT DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      views_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      subscribed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL,
      employment_type TEXT NOT NULL DEFAULT 'Full-Time',
      experience_range TEXT NOT NULL DEFAULT '2-5 Years',
      salary_range TEXT NOT NULL DEFAULT 'Competitive',
      description TEXT NOT NULL,
      requirements_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER DEFAULT NULL,
      job_title TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      linkedin_url TEXT DEFAULT '',
      cover_letter TEXT DEFAULT '',
      resume_filename TEXT DEFAULT '',
      resume_path TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','shortlisted','interview','rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_user_id INTEGER NOT NULL,
      sender_user_id INTEGER NOT NULL,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('agent','agent_admin')),
      message_text TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (agent_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info','success','warning')),
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL UNIQUE,
      channel TEXT NOT NULL DEFAULT 'email',
      display_name TEXT DEFAULT 'SAB Customer',
      otp_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_bank_offers_slug ON bank_offers(loan_slug, is_visible);
    CREATE INDEX IF NOT EXISTS idx_applications_user ON loan_applications(user_id);
    CREATE INDEX IF NOT EXISTS idx_applications_agent ON loan_applications(agent_id);
    CREATE INDEX IF NOT EXISTS idx_applications_status ON loan_applications(status);
    CREATE INDEX IF NOT EXISTS idx_chat_agent ON chat_messages(agent_user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_otp_identifier ON otp_challenges(identifier);
  `);
}

async function initDatabase(options = {}) {
  const opts = typeof options === 'string' ? { dbPath: options } : options || {};
  const fallbackPath = process.env.VERCEL
    ? '/tmp/sabloanss.db'
    : path.resolve(__dirname, '../../data/sabloanss.db');
  const dbPath = opts.dbPath || process.env.DB_PATH || fallbackPath;
  const tursoUrl =
    dbPath === ':memory:'
      ? ''
      : opts.tursoUrl !== undefined
      ? opts.tursoUrl
      : String(process.env.TURSO_DATABASE_URL || '').trim();
  const tursoAuthToken =
    opts.tursoAuthToken !== undefined
      ? opts.tursoAuthToken
      : String(process.env.TURSO_AUTH_TOKEN || '').trim();

  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const adapter = tursoUrl
      ? createTursoAdapter(tursoUrl, tursoAuthToken)
      : createLocalAdapter(dbPath);
    await createSchema(adapter);
    dbInstance = adapter;
    return dbInstance;
  })();

  try {
    return await initPromise;
  } finally {
    initPromise = null;
  }
}

function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase(options) first.');
  }
  return dbInstance;
}

function closeDatabase() {
  const target = dbInstance;
  dbInstance = null;
  initPromise = null;
  if (target) {
    return Promise.resolve(target.close());
  }
  return Promise.resolve();
}

module.exports = {
  initDatabase,
  getDb,
  closeDatabase,
  createSchema,
};
