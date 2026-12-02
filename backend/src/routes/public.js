const express = require('express');
const env = require('../config/env');
const { getDb } = require('../db/database');
const { asyncHandler } = require('../utils/asyncHandler');
const { calculateEmi, amortizationToCsv } = require('../utils/emi');
const { uploadResume, persistUploadedFile } = require('../middleware/upload');
const { isValidEmail, isValidPhone, normalizePhone, parsePositiveInt, sanitizeText } = require('../utils/validators');

function parseLoanRow(row) {
  if (!row) return null;
  return {
    ...row,
    has_wizard: Boolean(row.has_wizard),
    is_active: Boolean(row.is_active),
    eligibility_salaried: safeJsonParse(row.eligibility_salaried_json, []),
    eligibility_self_employed: safeJsonParse(row.eligibility_self_employed_json, []),
    documents: safeJsonParse(row.documents_json, []),
    features: safeJsonParse(row.features_json, []),
  };
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

const router = express.Router();

// GET /api/public/auth-config
router.get('/auth-config', (_req, res) => {
  return res.json({
    success: true,
    data: {
      otpSandboxEnabled: env.ALLOW_DEMO_OTP_PREVIEW,
      googleSandboxEnabled: !env.isProd && env.ALLOW_DEMO_OTP_PREVIEW,
      googleClientConfigured: Boolean(env.GOOGLE_CLIENT_ID),
    },
  });
});

// GET /api/public/home-data
router.get(
  '/home-data',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [rawBanners, rawLoans, recentBlogs, bankCountRow] = await Promise.all([
      db.prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all(),
      db
        .prepare(`
          SELECT lc.*,
            (SELECT COUNT(*) FROM bank_offers bo WHERE bo.loan_slug = lc.slug AND bo.is_visible = 1) AS visible_banks_count
          FROM loan_categories lc
          WHERE lc.is_active = 1
          ORDER BY lc.sort_order ASC, lc.id ASC
        `)
        .all(),
      db
        .prepare(`
          SELECT id, slug, title, excerpt, category, author_name, author_role, read_time, cover_image, is_featured, views_count, published_at
          FROM blog_posts
          WHERE is_published = 1
          ORDER BY is_featured DESC, published_at DESC, id DESC
          LIMIT 3
        `)
        .all(),
      db.prepare('SELECT COUNT(DISTINCT bank_code) AS cnt FROM bank_offers WHERE is_visible = 1').get(),
    ]);

    const banners = rawBanners.map((b) => ({ ...b, is_active: Boolean(b.is_active) }));
    const loans = rawLoans.map(parseLoanRow);
    const totalPartnerBanks = Number(bankCountRow?.cnt || 0);

    return res.json({
      success: true,
      data: {
        banners,
        loans,
        recentBlogs,
        stats: {
          disbursedCr: '₹2,400+ Cr',
          partnerBanks: `${Math.max(35, totalPartnerBanks + 20)}+`,
          happyBorrowers: '1.8 Lakh+',
          approvalRate: '98.4%',
        },
      },
    });
  })
);

// GET /api/public/loans
router.get(
  '/loans',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rawLoans = await db
      .prepare(`
        SELECT lc.*,
          (SELECT COUNT(*) FROM bank_offers bo WHERE bo.loan_slug = lc.slug AND bo.is_visible = 1) AS visible_banks_count
        FROM loan_categories lc
        WHERE lc.is_active = 1
        ORDER BY lc.sort_order ASC, lc.id ASC
      `)
      .all();

    return res.json({ success: true, data: rawLoans.map(parseLoanRow) });
  })
);

// GET /api/public/loans/:slug
router.get(
  '/loans/:slug',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const slug = sanitizeText(req.params.slug, 80);
    const loanRow = await db.prepare('SELECT * FROM loan_categories WHERE slug = ? AND is_active = 1').get(slug);

    if (!loanRow) {
      return res.status(404).json({ success: false, message: 'Loan category not found.' });
    }

    const search = sanitizeText(req.query.search || '', 80).toLowerCase();
    const sort = sanitizeText(req.query.sort || 'rate_asc', 30);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    let orderSql = 'interest_rate_min ASC, rating DESC';
    if (sort === 'rate_desc') orderSql = 'interest_rate_min DESC';
    else if (sort === 'rating_desc') orderSql = 'rating DESC, interest_rate_min ASC';
    else if (sort === 'tenure_desc') orderSql = 'max_tenure_years DESC, interest_rate_min ASC';

    const allBanks = await db
      .prepare(`SELECT * FROM bank_offers WHERE loan_slug = ? AND is_visible = 1 ORDER BY ${orderSql}`)
      .all(slug);

    const filtered = search
      ? allBanks.filter(
          (b) =>
            b.bank_name.toLowerCase().includes(search) ||
            b.bank_code.toLowerCase().includes(search) ||
            b.special_offers.toLowerCase().includes(search)
        )
      : allBanks;

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const banks = filtered.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      success: true,
      data: {
        loan: parseLoanRow(loanRow),
        banks,
        pagination: {
          total,
          page: safePage,
          limit,
          totalPages,
        },
      },
    });
  })
);

// POST /api/public/emi/calculate
router.post('/emi/calculate', (req, res) => {
  try {
    const { principal, annualRate, tenureMonths } = req.body || {};
    const result = calculateEmi({ principal, annualRate, tenureMonths });
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/public/emi/export-csv
router.post('/emi/export-csv', (req, res) => {
  try {
    const { principal, annualRate, tenureMonths } = req.body || {};
    const result = calculateEmi({ principal, annualRate, tenureMonths });
    const csv = amortizationToCsv(result);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sab-loanss-amortization-schedule.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/public/blogs
router.get(
  '/blogs',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const category = sanitizeText(req.query.category || '', 60);
    const search = sanitizeText(req.query.search || '', 100).toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 6));

    const allPosts = await db
      .prepare(`
        SELECT id, slug, title, excerpt, category, author_name, author_role, read_time, cover_image, is_featured, views_count, published_at
        FROM blog_posts
        WHERE is_published = 1
        ORDER BY is_featured DESC, published_at DESC, id DESC
      `)
      .all();

    const categories = [...new Set(allPosts.map((p) => p.category))];
    const featured = allPosts.find((p) => p.is_featured === 1) || allPosts[0] || null;

    const filtered = allPosts.filter((p) => {
      const catOk = !category || category === 'All' || p.category.toLowerCase() === category.toLowerCase();
      const qOk =
        !search ||
        p.title.toLowerCase().includes(search) ||
        p.excerpt.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search);
      return catOk && qOk;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const posts = filtered.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      success: true,
      data: {
        featured,
        posts,
        categories,
        recent: allPosts.slice(0, 4),
        pagination: { total, page: safePage, limit, totalPages },
      },
    });
  })
);

// GET /api/public/blogs/:slug
router.get(
  '/blogs/:slug',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const slug = sanitizeText(req.params.slug, 120);
    const post = await db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1').get(slug);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Blog article not found.' });
    }

    await db.prepare('UPDATE blog_posts SET views_count = views_count + 1 WHERE id = ?').run(post.id);

    const recent = await db
      .prepare(`
        SELECT id, slug, title, category, read_time, published_at
        FROM blog_posts
        WHERE is_published = 1 AND id != ?
        ORDER BY published_at DESC, id DESC
        LIMIT 4
      `)
      .all(post.id);

    return res.json({
      success: true,
      data: {
        post: { ...post, views_count: post.views_count + 1 },
        recent,
      },
    });
  })
);

// POST /api/public/newsletter
router.post(
  '/newsletter',
  asyncHandler(async (req, res) => {
    const email = sanitizeText(req.body?.email || '', 150).toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const db = getDb();
    const existing = await db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email);
    if (existing) {
      return res.json({ success: true, message: 'You are already subscribed to SAB Loanss Insights.' });
    }
    await db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(email);
    return res.status(201).json({ success: true, message: 'Subscribed successfully! Weekly rate & credit alerts enabled.' });
  })
);

// GET /api/public/careers
router.get(
  '/careers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const search = sanitizeText(req.query.search || '', 100).toLowerCase();
    const rawJobs = await db.prepare('SELECT * FROM jobs WHERE is_active = 1 ORDER BY id ASC').all();

    const jobs = rawJobs
      .map((j) => ({
        ...j,
        requirements: safeJsonParse(j.requirements_json, []),
      }))
      .filter((j) => {
        if (!search) return true;
        return (
          j.title.toLowerCase().includes(search) ||
          j.department.toLowerCase().includes(search) ||
          j.location.toLowerCase().includes(search)
        );
      });

    const team = [
      { name: 'Siddharth Kulkarni', role: 'Founder & Managing Director', bio: '14+ years scaling retail & MSME lending technology across Maharashtra.' },
      { name: 'Ananya Deshpande', role: 'Chief Credit & Compliance Officer', bio: 'Former senior bank credit architect overseeing RBI-aligned underwriting.' },
      { name: 'Rohan Joshi', role: 'VP Engineering & Security', bio: 'Architecting high-availability APIs, Account Aggregator rails & data protection.' },
    ];

    const awards = [
      { title: 'Best Emerging Digital Loan Aggregator', org: 'India Fintech Forum 2025' },
      { title: 'Excellence in Channel Partner Empowerment', org: 'Maharashtra MSME Conclave' },
      { title: 'Customer Transparency & Rate Honesty Award', org: 'Consumer Credit Guild' },
    ];

    return res.json({
      success: true,
      data: { jobs, team, awards },
    });
  })
);

// POST /api/public/careers/apply
router.post(
  '/careers/apply',
  uploadResume.single('resume'),
  asyncHandler(async (req, res) => {
    const db = getDb();
    const fullName = sanitizeText(req.body?.fullName, 120);
    const email = sanitizeText(req.body?.email, 150).toLowerCase();
    const rawPhone = sanitizeText(req.body?.phone, 25);
    const phone = normalizePhone(rawPhone);
    const jobTitle = sanitizeText(req.body?.jobTitle || 'General Application', 140);
    const rawJobId = req.body?.jobId;
    const linkedinUrl = sanitizeText(req.body?.linkedinUrl || '', 250);
    const coverLetter = sanitizeText(req.body?.coverLetter || '', 2000);

    if (!fullName || !isValidEmail(email) || !isValidPhone(rawPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Valid full name, email address, and 10+ digit phone number are required.',
      });
    }

    let validatedJobId = null;
    if (rawJobId !== undefined && rawJobId !== null && String(rawJobId).trim() !== '') {
      const parsedId = parsePositiveInt(rawJobId);
      const jobRow = parsedId
        ? await db.prepare('SELECT id FROM jobs WHERE id = ? AND is_active = 1').get(parsedId)
        : null;
      if (!jobRow) {
        return res.status(400).json({
          success: false,
          message: 'Selected job posting was not found or is no longer open.',
        });
      }
      validatedJobId = jobRow.id;
    }

    const resumeFilename = req.file ? req.file.originalname : '';
    const resumePath = req.file ? await persistUploadedFile(req.file, 'resumes') : '';

    const info = await db
      .prepare(`
        INSERT INTO job_applications (job_id, job_title, full_name, email, phone, linkedin_url, cover_letter, resume_filename, resume_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        validatedJobId,
        jobTitle,
        fullName,
        email,
        phone,
        linkedinUrl,
        coverLetter,
        resumeFilename,
        resumePath
      );

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully! Our Thane HR team will reach out shortly.',
      data: {
        applicationId: Number(info.lastInsertRowid),
        resumeUploaded: Boolean(req.file),
      },
    });
  })
);

module.exports = router;
