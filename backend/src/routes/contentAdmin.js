const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireRoles } = require('../middleware/auth');
const { uploadMedia, persistUploadedFile } = require('../middleware/upload');
const { asyncHandler } = require('../utils/asyncHandler');
const { notifyUsers } = require('../utils/applicationHelpers');
const { parsePositiveInt, sanitizeText, slugify } = require('../utils/validators');
const { round2 } = require('../utils/emi');

const router = express.Router();

router.use(authenticate, requireRoles('content_admin'));

// GET /api/admin/content/overview
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [applications, rawBanners, rawBlogs, loans, jobApplications, subscribers] = await Promise.all([
      db
        .prepare(`
          SELECT la.*, u.name AS agent_name
          FROM loan_applications la
          LEFT JOIN users u ON u.id = la.agent_id
          ORDER BY la.created_at DESC, la.id DESC
        `)
        .all(),
      db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id ASC').all(),
      db.prepare('SELECT * FROM blog_posts ORDER BY is_featured DESC, published_at DESC, id DESC').all(),
      db
        .prepare(`
          SELECT lc.*,
            (SELECT COUNT(*) FROM bank_offers bo WHERE bo.loan_slug = lc.slug) AS total_banks,
            (SELECT COUNT(*) FROM bank_offers bo WHERE bo.loan_slug = lc.slug AND bo.is_visible = 1) AS visible_banks
          FROM loan_categories lc
          ORDER BY lc.sort_order ASC, lc.id ASC
        `)
        .all(),
      db.prepare('SELECT * FROM job_applications ORDER BY created_at DESC, id DESC').all(),
      db.prepare('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC').all(),
    ]);

    const banners = rawBanners.map((b) => ({ ...b, is_active: Boolean(b.is_active) }));
    const blogs = rawBlogs.map((p) => ({
      ...p,
      is_featured: Boolean(p.is_featured),
      is_published: Boolean(p.is_published),
    }));

    const categoryCountsMap = new Map();
    const statusCounts = { pending: 0, under_review: 0, approved: 0, disbursed: 0, rejected: 0 };
    let totalVolume = 0;

    for (const app of applications) {
      categoryCountsMap.set(app.loan_name, (categoryCountsMap.get(app.loan_name) || 0) + 1);
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
      totalVolume += Number(app.requested_amount || 0);
    }

    const byCategory = Array.from(categoryCountsMap.entries()).map(([name, count]) => ({ name, count }));

    return res.json({
      success: true,
      data: {
        stats: {
          totalApplications: applications.length,
          pendingApplications: statusCounts.pending + statusCounts.under_review,
          approvedApplications: statusCounts.approved + statusCounts.disbursed,
          activeBanners: banners.filter((b) => b.is_active).length,
          publishedBlogs: blogs.filter((b) => b.is_published).length,
          subscribersCount: subscribers.length,
          jobApplicantsCount: jobApplications.length,
          totalVolume: round2(totalVolume),
        },
        analytics: {
          byCategory,
          byStatus: statusCounts,
        },
        applications,
        banners,
        blogs,
        loans,
        jobApplications,
        subscribers,
      },
    });
  })
);

// PATCH /api/admin/content/applications/:id/status
router.patch(
  '/applications/:id/status',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }
    const status = sanitizeText(req.body?.status, 30);
    const adminRemarks = sanitizeText(req.body?.adminRemarks || '', 500);

    if (!['pending', 'under_review', 'approved', 'disbursed', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid application status.' });
    }

    const appRow = await db.prepare('SELECT * FROM loan_applications WHERE id = ?').get(id);
    if (!appRow) {
      return res.status(404).json({ success: false, message: 'Loan application not found.' });
    }

    await db
      .prepare(`
        UPDATE loan_applications
        SET status = ?, admin_remarks = ?, updated_at = datetime('now')
        WHERE id = ?
      `)
      .run(status, adminRemarks || appRow.admin_remarks, id);

    if (appRow.agent_id) {
      const sumRow = await db
        .prepare("SELECT COALESCE(SUM(commission_amount), 0) AS total FROM loan_applications WHERE agent_id = ? AND status = 'disbursed'")
        .get(appRow.agent_id);
      const disbursedSum = Number(sumRow?.total || 0);
      await db.prepare('UPDATE agent_profiles SET total_earnings = ? WHERE user_id = ?').run(round2(disbursedSum), appRow.agent_id);
    }

    await notifyUsers(db, [appRow.user_id, appRow.agent_id], {
      title: `Application ${appRow.application_number}: ${status.replace('_', ' ').toUpperCase()}`,
      message: adminRemarks || `Status updated to ${status.replace('_', ' ')}.`,
      type: status === 'approved' || status === 'disbursed' ? 'success' : status === 'rejected' ? 'warning' : 'info',
    });

    const updated = await db.prepare('SELECT * FROM loan_applications WHERE id = ?').get(id);
    return res.json({ success: true, message: 'Application status updated.', data: updated });
  })
);

// POST /api/admin/content/upload-media
router.post(
  '/upload-media',
  uploadMedia.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required.' });
    }
    const url = await persistUploadedFile(req.file, 'media');
    return res.status(201).json({
      success: true,
      data: {
        url,
        filename: req.file.originalname,
      },
    });
  })
);

// BANNERS CRUD
router.post(
  '/banners',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const title = sanitizeText(req.body?.title, 160);
    const subtitle = sanitizeText(req.body?.subtitle, 300);
    const ctaText = sanitizeText(req.body?.cta_text || 'Explore Now', 60);
    const ctaLink = sanitizeText(req.body?.cta_link || '/apply/personal-loan', 200);
    const badgeText = sanitizeText(req.body?.badge_text || 'Featured Offer', 60);
    const slideTheme = sanitizeText(req.body?.slide_theme || 'slide-bg-0', 40);
    const mediaUrl = sanitizeText(req.body?.media_url || '', 300);

    if (!title || !subtitle) {
      return res.status(400).json({ success: false, message: 'Banner title and subtitle are required.' });
    }

    const maxSortRow = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM banners').get();
    const maxSort = Number(maxSortRow?.m || 0);
    const info = await db
      .prepare(`
        INSERT INTO banners (title, subtitle, cta_text, cta_link, badge_text, slide_theme, media_url, is_active, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      `)
      .run(title, subtitle, ctaText, ctaLink, badgeText, slideTheme, mediaUrl, maxSort + 1);

    const created = await db.prepare('SELECT * FROM banners WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      success: true,
      message: 'Banner created.',
      data: { ...created, is_active: Boolean(created.is_active) },
    });
  })
);

router.put(
  '/banners/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid banner ID.' });
    }
    const existing = await db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Banner not found.' });
    }

    const title = sanitizeText(req.body?.title ?? existing.title, 160);
    const subtitle = sanitizeText(req.body?.subtitle ?? existing.subtitle, 300);
    const ctaText = sanitizeText(req.body?.cta_text ?? existing.cta_text, 60);
    const ctaLink = sanitizeText(req.body?.cta_link ?? existing.cta_link, 200);
    const badgeText = sanitizeText(req.body?.badge_text ?? existing.badge_text, 60);
    const slideTheme = sanitizeText(req.body?.slide_theme ?? existing.slide_theme, 40);
    const mediaUrl = sanitizeText(req.body?.media_url ?? existing.media_url, 300);
    const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

    await db
      .prepare(`
        UPDATE banners
        SET title = ?, subtitle = ?, cta_text = ?, cta_link = ?, badge_text = ?, slide_theme = ?, media_url = ?, is_active = ?
        WHERE id = ?
      `)
      .run(title, subtitle, ctaText, ctaLink, badgeText, slideTheme, mediaUrl, isActive, id);

    const updated = await db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    return res.json({
      success: true,
      message: 'Banner updated.',
      data: { ...updated, is_active: Boolean(updated.is_active) },
    });
  })
);

router.patch(
  '/banners/:id/toggle',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid banner ID.' });
    }
    const existing = await db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Banner not found.' });
    }
    const nextActive = existing.is_active ? 0 : 1;
    await db.prepare('UPDATE banners SET is_active = ? WHERE id = ?').run(nextActive, id);
    return res.json({
      success: true,
      message: `Banner ${nextActive ? 'activated' : 'deactivated'}.`,
      data: { ...existing, is_active: Boolean(nextActive) },
    });
  })
);

router.delete(
  '/banners/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid banner ID.' });
    }
    const info = await db.prepare('DELETE FROM banners WHERE id = ?').run(id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Banner not found.' });
    }
    return res.json({ success: true, message: 'Banner deleted.' });
  })
);

// BLOGS CRUD
router.post(
  '/blogs',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const title = sanitizeText(req.body?.title, 200);
    const excerpt = sanitizeText(req.body?.excerpt, 400);
    const content = sanitizeText(req.body?.content, 12000);
    const category = sanitizeText(req.body?.category || 'Personal Finance', 80);
    const authorName = sanitizeText(req.body?.author_name || req.user.name, 100);
    const authorRole = sanitizeText(req.body?.author_role || 'Editorial Desk', 100);
    const readTime = sanitizeText(req.body?.read_time || '5 min read', 30);
    const coverImage = sanitizeText(req.body?.cover_image || '', 300);
    const isFeatured = req.body?.is_featured ? 1 : 0;

    if (!title || !excerpt || !content) {
      return res.status(400).json({ success: false, message: 'Title, excerpt, and article content are required.' });
    }

    let slug = slugify(req.body?.slug || title) || `post-${Date.now()}`;
    const exists = await db.prepare('SELECT id FROM blog_posts WHERE slug = ?').get(slug);
    if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const info = await db
      .prepare(`
        INSERT INTO blog_posts (
          slug, title, excerpt, content, category, author_name, author_role,
          read_time, cover_image, is_featured, is_published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `)
      .run(slug, title, excerpt, content, category, authorName, authorRole, readTime, coverImage, isFeatured);

    const created = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      success: true,
      message: 'Blog article published.',
      data: { ...created, is_featured: Boolean(created.is_featured), is_published: Boolean(created.is_published) },
    });
  })
);

router.put(
  '/blogs/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid blog article ID.' });
    }
    const existing = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Blog article not found.' });
    }

    const title = sanitizeText(req.body?.title ?? existing.title, 200);
    const excerpt = sanitizeText(req.body?.excerpt ?? existing.excerpt, 400);
    const content = sanitizeText(req.body?.content ?? existing.content, 12000);
    const category = sanitizeText(req.body?.category ?? existing.category, 80);
    const authorName = sanitizeText(req.body?.author_name ?? existing.author_name, 100);
    const readTime = sanitizeText(req.body?.read_time ?? existing.read_time, 30);
    const coverImage = sanitizeText(req.body?.cover_image ?? existing.cover_image, 300);
    const isFeatured = req.body?.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured;
    const isPublished = req.body?.is_published !== undefined ? (req.body.is_published ? 1 : 0) : existing.is_published;

    await db
      .prepare(`
        UPDATE blog_posts
        SET title = ?, excerpt = ?, content = ?, category = ?, author_name = ?, read_time = ?,
            cover_image = ?, is_featured = ?, is_published = ?, updated_at = datetime('now')
        WHERE id = ?
      `)
      .run(title, excerpt, content, category, authorName, readTime, coverImage, isFeatured, isPublished, id);

    const updated = await db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    return res.json({
      success: true,
      message: 'Blog article updated.',
      data: { ...updated, is_featured: Boolean(updated.is_featured), is_published: Boolean(updated.is_published) },
    });
  })
);

router.delete(
  '/blogs/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid blog article ID.' });
    }
    const info = await db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Blog article not found.' });
    }
    return res.json({ success: true, message: 'Blog article deleted.' });
  })
);

// LOAN-BANK VISIBILITY & OFFERS MANAGEMENT
router.get(
  '/loans/:slug/banks',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const slug = sanitizeText(req.params.slug, 80);
    const loan = await db.prepare('SELECT * FROM loan_categories WHERE slug = ?').get(slug);
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan category not found.' });
    }

    const rawBanks = await db
      .prepare('SELECT * FROM bank_offers WHERE loan_slug = ? ORDER BY sort_order ASC, interest_rate_min ASC')
      .all(slug);
    const banks = rawBanks.map((b) => ({ ...b, is_visible: Boolean(b.is_visible) }));

    return res.json({ success: true, data: { loan, banks } });
  })
);

router.patch(
  '/banks/:id/toggle',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid bank offer ID.' });
    }
    const bank = await db.prepare('SELECT * FROM bank_offers WHERE id = ?').get(id);
    if (!bank) {
      return res.status(404).json({ success: false, message: 'Bank offer not found.' });
    }

    const nextVisible = bank.is_visible ? 0 : 1;
    await db.prepare('UPDATE bank_offers SET is_visible = ? WHERE id = ?').run(nextVisible, id);

    return res.json({
      success: true,
      message: `${bank.bank_name} is now ${nextVisible ? 'visible' : 'hidden'} on public tables.`,
      data: { ...bank, is_visible: Boolean(nextVisible) },
    });
  })
);

router.post(
  '/banks',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const loanSlug = sanitizeText(req.body?.loan_slug, 80);
    const bankName = sanitizeText(req.body?.bank_name, 120);
    const bankCode = sanitizeText(req.body?.bank_code || bankName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6), 20).toUpperCase();
    const logoColor = sanitizeText(req.body?.logo_color || '#1e40af', 20);
    const rateMin = Number(req.body?.interest_rate_min ?? 9.5);
    const rateMax = Number(req.body?.interest_rate_max ?? 14.5);
    const processingFee = sanitizeText(req.body?.processing_fee || '1.00% + GST', 80);
    const maxTenureYears = Math.max(1, Math.min(35, parseInt(req.body?.max_tenure_years, 10) || 5));
    const minLoanAmount = Math.max(1000, Number(req.body?.min_loan_amount ?? 50000));
    const maxLoanAmount = Math.max(minLoanAmount, Number(req.body?.max_loan_amount ?? 5000000));
    const approvalTime = sanitizeText(req.body?.approval_time || '24-48 Hours', 60);
    const specialOffers = sanitizeText(req.body?.special_offers || 'Competitive partner rates', 200);
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating ?? 4.6) || 4.6));

    if (!loanSlug || !bankName) {
      return res.status(400).json({ success: false, message: 'Loan category and bank name are required.' });
    }
    const loanCategory = await db.prepare('SELECT slug FROM loan_categories WHERE slug = ?').get(loanSlug);
    if (!loanCategory) {
      return res.status(404).json({ success: false, message: 'Selected loan category was not found.' });
    }
    if (!Number.isFinite(rateMin) || !Number.isFinite(rateMax) || rateMin < 0 || rateMax > 60 || rateMax < rateMin) {
      return res.status(400).json({
        success: false,
        message: 'Interest rates must be valid numbers between 0% and 60%, with Max Rate >= Min Rate.',
      });
    }

    const info = await db
      .prepare(`
        INSERT INTO bank_offers (
          loan_slug, bank_name, bank_code, logo_color,
          interest_rate_min, interest_rate_max, processing_fee,
          max_tenure_years, min_loan_amount, max_loan_amount,
          approval_time, special_offers, rating, is_visible, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 99)
      `)
      .run(
        loanSlug,
        bankName,
        bankCode || 'BANK',
        logoColor,
        rateMin,
        rateMax,
        processingFee,
        maxTenureYears,
        minLoanAmount,
        maxLoanAmount,
        approvalTime,
        specialOffers,
        rating
      );

    const created = await db.prepare('SELECT * FROM bank_offers WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      success: true,
      message: 'Bank offer added.',
      data: { ...created, is_visible: Boolean(created.is_visible) },
    });
  })
);

router.delete(
  '/banks/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid bank offer ID.' });
    }
    const info = await db.prepare('DELETE FROM bank_offers WHERE id = ?').run(id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Bank offer not found.' });
    }
    return res.json({ success: true, message: 'Bank offer deleted.' });
  })
);

// JOB APPLICATION STATUS UPDATE
router.patch(
  '/careers/applications/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid career application ID.' });
    }
    const status = sanitizeText(req.body?.status, 30);
    if (!['received', 'shortlisted', 'interview', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid career application status.' });
    }
    const info = await db.prepare('UPDATE job_applications SET status = ? WHERE id = ?').run(status, id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Job application not found.' });
    }
    return res.json({ success: true, message: `Applicant marked as ${status}.` });
  })
);

module.exports = router;
