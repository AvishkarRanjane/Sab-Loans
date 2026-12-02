const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { initDatabase } = require('./database');
const { LOAN_CATEGORIES, BANK_OFFERS, BANNERS, BLOG_POSTS, JOBS } = require('./seedData');

async function seedDatabase(db, { forceReset = false } = {}) {
  const existingLoansRow = await db.prepare('SELECT COUNT(*) AS cnt FROM loan_categories').get();
  const existingLoans = Number(existingLoansRow?.cnt || 0);
  if (existingLoans > 0 && !forceReset) {
    return { seeded: false, reason: 'Database already contains data.' };
  }

  if (forceReset) {
    await db.exec(`
      DELETE FROM otp_challenges;
      DELETE FROM notifications;
      DELETE FROM chat_messages;
      DELETE FROM job_applications;
      DELETE FROM jobs;
      DELETE FROM newsletter_subscribers;
      DELETE FROM blog_posts;
      DELETE FROM banners;
      DELETE FROM loan_applications;
      DELETE FROM bank_offers;
      DELETE FROM loan_categories;
      DELETE FROM agent_profiles;
      DELETE FROM users;
    `);
  }

  // 1. Seed Users (Customer, Agents, Agent Admin, Content Admin) idempotently
  const upsertUser = forceReset
    ? db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, credit_score, pan_number, monthly_income, employment_type, city)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
    : db.prepare(`
        INSERT OR IGNORE INTO users (name, email, phone, password_hash, role, status, credit_score, pan_number, monthly_income, employment_type, city)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

  const customerHash = bcrypt.hashSync('Customer@123', 10);
  const agentHash = bcrypt.hashSync('Agent@123', 10);
  const adminHash = bcrypt.hashSync('Admin@123', 10);

  await upsertUser.run(
    'Riya Sharma',
    'customer@sabloanss.in',
    '9820411223',
    customerHash,
    'customer',
    'active',
    764,
    'ABCPS1234K',
    85000,
    'Salaried',
    'Thane West'
  );
  await upsertUser.run(
    'Siddharth Verma',
    'agent@sabloanss.in',
    '9876543210',
    agentHash,
    'agent',
    'approved',
    780,
    'BMKPV4421R',
    120000,
    'Self-Employed',
    'Mumbai'
  );
  await upsertUser.run(
    'Neha Kulkarni',
    'neha.partner@sabloanss.in',
    '9819002211',
    agentHash,
    'agent',
    'approved',
    755,
    'CFTPK7721A',
    95000,
    'Self-Employed',
    'Pune'
  );
  await upsertUser.run(
    'Karan Malhotra',
    'pending.agent@sabloanss.in',
    '9765432109',
    agentHash,
    'agent',
    'pending',
    730,
    'DFGPM9912L',
    70000,
    'Self-Employed',
    'Nashik'
  );
  await upsertUser.run(
    'Vikash Dubey',
    'rejected.agent@sabloanss.in',
    '9123456780',
    agentHash,
    'agent',
    'rejected',
    680,
    'HJUPD1122Z',
    45000,
    'Self-Employed',
    'Surat'
  );
  await upsertUser.run(
    'Ananya Rao (Agent Ops)',
    'agentadmin@sabloanss.in',
    '9773848168',
    adminHash,
    'agent_admin',
    'active',
    800,
    'AAACA0001A',
    0,
    'Admin',
    'Thane West'
  );
  await upsertUser.run(
    'Devendra Naik (Content Admin)',
    'contentadmin@sabloanss.in',
    '9773848169',
    adminHash,
    'content_admin',
    'active',
    800,
    'AAACC0002B',
    0,
    'Admin',
    'Thane West'
  );

  // Re-check in case a parallel cold-start worker already completed seeding
  if (!forceReset) {
    const postCheck = await db.prepare('SELECT COUNT(*) AS cnt FROM loan_categories').get();
    if (Number(postCheck?.cnt || 0) > 0) {
      return { seeded: false, reason: 'Database seeded concurrently by sibling worker.' };
    }
  }

  const getUserIdByEmail = async (email) => {
    const row = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    return Number(row?.id || 0);
  };

  const [customerId, agent1Id, agent2Id, pendingAgentId, rejectedAgentId, agentAdminId] = await Promise.all([
    getUserIdByEmail('customer@sabloanss.in'),
    getUserIdByEmail('agent@sabloanss.in'),
    getUserIdByEmail('neha.partner@sabloanss.in'),
    getUserIdByEmail('pending.agent@sabloanss.in'),
    getUserIdByEmail('rejected.agent@sabloanss.in'),
    getUserIdByEmail('agentadmin@sabloanss.in'),
  ]);

  const nowIso = new Date().toISOString();
  const statements = [];

  // 2. Seed Agent Profiles
  const agentProfileSql = `
    INSERT INTO agent_profiles (
      user_id, agent_code, agency_name, pan_number, aadhaar_last4, city, state,
      experience_years, bank_account_last4, ifsc_code, commission_rate, total_earnings,
      verification_notes, verified_by, verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  statements.push(
    {
      sql: agentProfileSql,
      args: [
        agent1Id,
        'SAB-AG-1001',
        'Verma FinServe Associates',
        'BMKPV4421R',
        '4821',
        'Mumbai',
        'Maharashtra',
        6,
        '9012',
        'HDFC0000142',
        1.5,
        48750,
        'Verified KYC, GST, and past DSA track record.',
        agentAdminId,
        nowIso,
      ],
    },
    {
      sql: agentProfileSql,
      args: [
        agent2Id,
        'SAB-AG-1002',
        'Kulkarni Credit Desk',
        'CFTPK7721A',
        '7734',
        'Pune',
        'Maharashtra',
        4,
        '4410',
        'SBIN0000454',
        1.25,
        18750,
        'Verified PAN & banking credentials.',
        agentAdminId,
        nowIso,
      ],
    },
    {
      sql: agentProfileSql,
      args: [
        pendingAgentId,
        'SAB-AG-1003',
        'Malhotra Wealth & Loans',
        'DFGPM9912L',
        '1940',
        'Nashik',
        'Maharashtra',
        2,
        '6623',
        'ICIC0000024',
        1.25,
        0,
        'Awaiting initial document review.',
        null,
        null,
      ],
    },
    {
      sql: agentProfileSql,
      args: [
        rejectedAgentId,
        'SAB-AG-1004',
        'Dubey Direct',
        'HJUPD1122Z',
        '5512',
        'Surat',
        'Gujarat',
        1,
        '3319',
        'AXIS0000081',
        1.0,
        0,
        'Incomplete PAN-Aadhaar linkage verification.',
        agentAdminId,
        nowIso,
      ],
    }
  );

  // 3. Seed 13 Loan Categories
  const loanSql = `
    INSERT INTO loan_categories (
      slug, name, short_tag, badge, theme_key, has_wizard,
      min_rate, max_rate, min_amount, max_amount, max_tenure_months,
      processing_fee_text, summary,
      eligibility_salaried_json, eligibility_self_employed_json,
      documents_json, features_json, is_active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `;
  LOAN_CATEGORIES.forEach((cat, idx) => {
    statements.push({
      sql: loanSql,
      args: [
        cat.slug,
        cat.name,
        cat.short_tag,
        cat.badge,
        cat.theme_key,
        cat.has_wizard,
        cat.min_rate,
        cat.max_rate,
        cat.min_amount,
        cat.max_amount,
        cat.max_tenure_months,
        cat.processing_fee_text,
        cat.summary,
        JSON.stringify(cat.eligibility_salaried),
        JSON.stringify(cat.eligibility_self_employed),
        JSON.stringify(cat.documents),
        JSON.stringify(cat.features),
        idx + 1,
      ],
    });
  });

  // 4. Seed Bank Offers
  const bankSql = `
    INSERT INTO bank_offers (
      loan_slug, bank_name, bank_code, logo_color,
      interest_rate_min, interest_rate_max, processing_fee,
      max_tenure_years, min_loan_amount, max_loan_amount,
      approval_time, special_offers, rating, is_visible, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `;
  BANK_OFFERS.forEach((b, idx) => {
    statements.push({
      sql: bankSql,
      args: [
        b.loan_slug,
        b.bank_name,
        b.bank_code,
        b.logo_color,
        b.interest_rate_min,
        b.interest_rate_max,
        b.processing_fee,
        b.max_tenure_years,
        b.min_loan_amount,
        b.max_loan_amount,
        b.approval_time,
        b.special_offers,
        b.rating,
        idx + 1,
      ],
    });
  });

  // 5. Seed Sample Loan Applications (Customer + Agent Referrals)
  const appSql = `
    INSERT INTO loan_applications (
      application_number, user_id, agent_id, loan_slug, loan_name, preferred_bank,
      applicant_name, applicant_email, applicant_phone, pan_number,
      employment_type, monthly_income, requested_amount, tenure_months, estimated_emi,
      purpose, form_details_json, status, admin_remarks, commission_amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  statements.push(
    {
      sql: appSql,
      args: [
        'SAB-2026-1001',
        customerId,
        null,
        'home-loan',
        'Home Loan',
        'SBI Home Loan',
        'Riya Sharma',
        'customer@sabloanss.in',
        '9820411223',
        'ABCPS1234K',
        'Salaried',
        85000,
        4500000,
        240,
        38626.86,
        '2BHK Residential Flat Purchase in Thane West',
        JSON.stringify({ propertyCity: 'Thane West', propertyValue: 5800000, builderType: 'RERA Registered' }),
        'approved',
        'CIBIL 764 verified; SBI sanction letter issued.',
        0,
      ],
    },
    {
      sql: appSql,
      args: [
        'SAB-2026-1002',
        customerId,
        null,
        'personal-loan',
        'Personal Loan',
        'HDFC Bank',
        'Riya Sharma',
        'customer@sabloanss.in',
        '9820411223',
        'ABCPS1234K',
        'Salaried',
        85000,
        350000,
        36,
        11375.87,
        'Home Interior & Modular Kitchen Upgrade',
        JSON.stringify({ employerName: 'Apex FinTech India Pvt Ltd', salaryBank: 'HDFC Bank' }),
        'pending',
        'Queued for income slip verification.',
        0,
      ],
    },
    {
      sql: appSql,
      args: [
        'SAB-2026-1003',
        null,
        agent1Id,
        'business-loan',
        'Business Loan',
        'HDFC Bank Business',
        'Mahesh Enterprises (Amit Patel)',
        'amit.patel@maheshtrade.in',
        '9820119988',
        'AABPM4321D',
        'Self-Employed',
        240000,
        2500000,
        48,
        65532.18,
        'Packaging Machinery & Working Capital',
        JSON.stringify({ gstNumber: '27AABPM4321D1Z5', businessVintageYears: 5, annualTurnover: 28000000 }),
        'disbursed',
        'Disbursed cleanly; agent payout credited.',
        37500,
      ],
    },
    {
      sql: appSql,
      args: [
        'SAB-2026-1004',
        null,
        agent1Id,
        'gold-loan',
        'Gold Loan',
        'Muthoot Finance',
        'Sunita Deshpande',
        'sunita.d@example.in',
        '9920554433',
        'CDFPS8812N',
        'Self-Employed',
        55000,
        750000,
        12,
        65884.12,
        'Short-term boutique inventory expansion',
        JSON.stringify({ goldWeightGrams: 185, purityKarat: '22K', valuationBranch: 'Thane West' }),
        'approved',
        'Gold purity 22K verified; ready for disbursal.',
        11250,
      ],
    },
    {
      sql: appSql,
      args: [
        'SAB-2026-1005',
        null,
        agent2Id,
        'education-loan',
        'Education Loan',
        'HDFC Credila',
        'Tanvi Gokhale',
        'tanvi.g@example.in',
        '9850123456',
        'ERTPG2109H',
        'Salaried',
        110000,
        1500000,
        120,
        19471.2,
        'MS Data Science Admit - TU Munich',
        JSON.stringify({ university: 'TU Munich', country: 'Germany', courseMonths: 24, coApplicantIncome: 110000 }),
        'under_review',
        'Evaluating co-applicant ITR & German admit letter.',
        18750,
      ],
    }
  );

  // 6. Seed Banners
  const bannerSql = `
    INSERT INTO banners (title, subtitle, cta_text, cta_link, badge_text, slide_theme, media_url, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `;
  BANNERS.forEach((b, idx) => {
    statements.push({
      sql: bannerSql,
      args: [b.title, b.subtitle, b.cta_text, b.cta_link, b.badge_text, b.slide_theme, b.media_url || '', idx + 1],
    });
  });

  // 7. Seed Blog Posts
  const blogSql = `
    INSERT INTO blog_posts (
      slug, title, excerpt, content, category, author_name, author_role,
      read_time, cover_image, is_featured, is_published, views_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `;
  BLOG_POSTS.forEach((p) => {
    statements.push({
      sql: blogSql,
      args: [
        p.slug,
        p.title,
        p.excerpt,
        p.content,
        p.category,
        p.author_name,
        p.author_role,
        p.read_time,
        p.cover_image || '',
        p.is_featured,
        p.views_count,
      ],
    });
  });

  // 8. Seed Jobs
  const jobSql = `
    INSERT INTO jobs (title, department, location, employment_type, experience_range, salary_range, description, requirements_json, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `;
  JOBS.forEach((j) => {
    statements.push({
      sql: jobSql,
      args: [
        j.title,
        j.department,
        j.location,
        j.employment_type,
        j.experience_range,
        j.salary_range,
        j.description,
        JSON.stringify(j.requirements),
      ],
    });
  });

  // 9. Seed Chat Messages
  const chatSql = `
    INSERT INTO chat_messages (agent_user_id, sender_user_id, sender_role, message_text, is_read)
    VALUES (?, ?, ?, ?, ?)
  `;
  statements.push(
    {
      sql: chatSql,
      args: [
        agent1Id,
        agent1Id,
        'agent',
        'Hi Team, my referral SAB-2026-1004 for Sunita Deshpande (22K Gold Loan) has completed valuation at Thane West branch.',
        1,
      ],
    },
    {
      sql: chatSql,
      args: [
        agent1Id,
        agentAdminId,
        'agent_admin',
        'Thanks Siddharth! We verified the Muthoot valuation slip and marked SAB-2026-1004 as Approved. Payout reflects automatically on disbursal.',
        1,
      ],
    },
    {
      sql: chatSql,
      args: [
        agent2Id,
        agent2Id,
        'agent',
        'Hello Ops, does HDFC Credila require original passport copy before issuing pre-visa sanction for Tanvi Gokhale?',
        0,
      ],
    }
  );

  // 10. Seed Notifications
  const notifSql = `
    INSERT INTO notifications (user_id, title, message, type, is_read)
    VALUES (?, ?, ?, ?, ?)
  `;
  statements.push(
    {
      sql: notifSql,
      args: [
        customerId,
        'Home Loan Approved (SAB-2026-1001)',
        'Congratulations! SBI Home Loan has issued final sanction for ₹45,00,000 at 8.35% p.a.',
        'success',
        0,
      ],
    },
    {
      sql: notifSql,
      args: [
        customerId,
        'Personal Loan Under Review',
        'Application SAB-2026-1002 is queued for digital salary slip verification.',
        'info',
        0,
      ],
    },
    {
      sql: notifSql,
      args: [
        agent1Id,
        'Commission Credited: ₹37,500',
        'Referral SAB-2026-1003 (Mahesh Enterprises) has been disbursed.',
        'success',
        0,
      ],
    }
  );

  // 11. Seed Newsletter Subscriber
  statements.push({
    sql: 'INSERT INTO newsletter_subscribers (email) VALUES (?)',
    args: ['investor.digest@example.in'],
  });

  await db.batch(statements);

  return { seeded: true };
}

if (require.main === module) {
  const forceReset = process.argv.includes('--reset');
  (async () => {
    const db = await initDatabase({
      dbPath: env.DB_PATH,
      tursoUrl: env.TURSO_DATABASE_URL,
      tursoAuthToken: env.TURSO_AUTH_TOKEN,
    });
    const res = await seedDatabase(db, { forceReset });
    console.log('Seed result:', res);
  })().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = {
  seedDatabase,
};
