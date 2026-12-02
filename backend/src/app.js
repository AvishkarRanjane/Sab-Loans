const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { initDatabase, getDb } = require('./db/database');
const { seedDatabase } = require('./db/seed');
const { asyncHandler } = require('./utils/asyncHandler');
const { notFoundApiHandler, errorHandler } = require('./middleware/errorHandler');

const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const customerRoutes = require('./routes/customer');
const agentRoutes = require('./routes/agent');
const agentAdminRoutes = require('./routes/agentAdmin');
const contentAdminRoutes = require('./routes/contentAdmin');

function createApp({
  dbPath = env.DB_PATH,
  tursoUrl = dbPath === ':memory:' ? '' : env.TURSO_DATABASE_URL,
  tursoAuthToken = dbPath === ':memory:' ? '' : env.TURSO_AUTH_TOKEN,
  seed = true,
} = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const readyPromise = (async () => {
    const db = await initDatabase({ dbPath, tursoUrl, tursoAuthToken });
    if (seed) {
      await seedDatabase(db);
    }
    return db;
  })();

  app.locals.ready = readyPromise;

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", 'https://accounts.google.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          frameSrc: ["'self'", 'https://www.google.com', 'https://accounts.google.com'],
          connectSrc: ["'self'", 'https://oauth2.googleapis.com'],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      const host = req.headers['x-forwarded-host'] || req.get('host');
      const sameOrigin = origin && host && (origin === `http://${host}` || origin === `https://${host}`);
      if (!origin || sameOrigin || env.CORS_ORIGINS.includes(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(null, { origin: false });
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 500 : 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many auth requests, please try again shortly.' },
  });

  app.use(
    '/api',
    asyncHandler(async (_req, _res, next) => {
      await readyPromise;
      next();
    })
  );

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      const db = getDb();
      const [loansRow, banksRow, appsRow] = await Promise.all([
        db.prepare('SELECT COUNT(*) AS c FROM loan_categories').get(),
        db.prepare('SELECT COUNT(*) AS c FROM bank_offers WHERE is_visible = 1').get(),
        db.prepare('SELECT COUNT(*) AS c FROM loan_applications').get(),
      ]);
      return res.json({
        success: true,
        status: 'healthy',
        service: 'SAB Loanss Node.js API',
        storage: db.isRemote ? 'turso-libsql' : 'sqlite',
        timestamp: new Date().toISOString(),
        counts: {
          loans: Number(loansRow?.c || 0),
          banks: Number(banksRow?.c || 0),
          applications: Number(appsRow?.c || 0),
        },
      });
    })
  );

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/agent', agentRoutes);
  app.use('/api/admin/agent-admin', agentAdminRoutes);
  app.use('/api/admin/content', contentAdminRoutes);

  app.use('/uploads', express.static(env.UPLOAD_DIR));

  app.use('/api', notFoundApiHandler);

  // Serve built React frontend from "../frontend/dist" when available
  if (fs.existsSync(env.FRONTEND_DIST_DIR)) {
    app.use(express.static(env.FRONTEND_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      return res.sendFile(path.join(env.FRONTEND_DIST_DIR, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        success: true,
        message:
          'SAB Loanss Backend API is running. Build the frontend inside "frontend" ("npm run build") or run Vite dev server ("npm run dev").',
      });
    });
  }

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
