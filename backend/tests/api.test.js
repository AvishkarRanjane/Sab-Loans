process.env.NODE_ENV = 'test';
process.env.ALLOW_DEMO_OTP_PREVIEW = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { closeDatabase } = require('../src/db/database');
const env = require('../src/config/env');

let server;
let baseUrl;
let beforeResumes = new Set();

test.before(async () => {
  closeDatabase();
  const resumeDir = path.join(env.UPLOAD_DIR, 'resumes');
  if (fs.existsSync(resumeDir)) {
    beforeResumes = new Set(fs.readdirSync(resumeDir));
  }
  const app = createApp({ dbPath: ':memory:', seed: true });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDatabase();
  const resumeDir = path.join(env.UPLOAD_DIR, 'resumes');
  if (fs.existsSync(resumeDir)) {
    for (const f of fs.readdirSync(resumeDir)) {
      if (!beforeResumes.has(f)) {
        fs.unlinkSync(path.join(resumeDir, f));
      }
    }
  }
});

async function api(path, { method = 'GET', token, body, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const resp = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await resp.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: resp.status, json, headers: resp.headers };
}

test('Health and Public Home/Loan/Blog/Career APIs return seeded data', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.counts.loans, 13);

  const home = await api('/api/public/home-data');
  assert.equal(home.status, 200);
  assert.equal(home.json.data.banners.length, 8);
  assert.equal(home.json.data.loans.length, 13);

  const gold = await api('/api/public/loans/gold-loan');
  assert.equal(gold.status, 200);
  assert.ok(gold.json.data.banks.length >= 4);

  const notFoundLoan = await api('/api/public/loans/non-existent-loan');
  assert.equal(notFoundLoan.status, 404);

  const blogs = await api('/api/public/blogs');
  assert.equal(blogs.status, 200);
  assert.ok(blogs.json.data.posts.length >= 6);

  const careers = await api('/api/public/careers?search=Node');
  assert.equal(careers.status, 200);
  assert.equal(careers.json.data.jobs.length, 1);

  const newsletter = await api('/api/public/newsletter', {
    method: 'POST',
    body: { email: 'qa.reader@example.in' },
  });
  assert.equal(newsletter.status, 201);
});

test('Customer Registration, OTP Flow, Profile Update, and RBAC isolation', async () => {
  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Priya Nair',
      email: 'priya.nair@example.in',
      phone: '9820998877',
      password: 'Password@123',
      city: 'Mumbai',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.data.token);
  assert.equal(reg.json.data.user.password_hash, undefined);

  // Duplicate email fails 409
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Priya Dup',
      email: 'priya.nair@example.in',
      phone: '9820998878',
      password: 'Password@123',
    },
  });
  assert.equal(dup.status, 409);

  // OTP Request & Verify
  const otpReq = await api('/api/auth/otp/request', {
    method: 'POST',
    body: { identifier: 'priya.nair@example.in' },
  });
  assert.equal(otpReq.status, 200);
  const code = otpReq.json.data.devOtpPreview;
  assert.match(code, /^\d{6}$/);

  const badVerify = await api('/api/auth/otp/verify', {
    method: 'POST',
    body: { identifier: 'priya.nair@example.in', otp: '000000' },
  });
  assert.equal(badVerify.status, 401);

  const goodVerify = await api('/api/auth/otp/verify', {
    method: 'POST',
    body: { identifier: 'priya.nair@example.in', otp: code },
  });
  assert.equal(goodVerify.status, 200);
  const customerToken = goodVerify.json.data.token;

  // Customer cannot access Admin or Agent endpoints
  const forbiddenAgent = await api('/api/agent/dashboard', { token: customerToken });
  assert.equal(forbiddenAgent.status, 403);
  const forbiddenAdmin = await api('/api/admin/content/overview', { token: customerToken });
  assert.equal(forbiddenAdmin.status, 403);

  // Customer submits a Home Loan application & sees it in dashboard
  const apply = await api('/api/applications', {
    method: 'POST',
    token: customerToken,
    body: {
      loanSlug: 'home-loan',
      preferredBank: 'SBI Home Loan',
      applicantName: 'Priya Nair',
      applicantEmail: 'priya.nair@example.in',
      applicantPhone: '9820998877',
      panNumber: 'ABCDE1234F',
      employmentType: 'Salaried',
      monthlyIncome: 115000,
      requestedAmount: 5500000,
      tenureMonths: 240,
      formDetails: { propertyCity: 'Thane West', propertyValue: 7000000 },
    },
  });
  assert.equal(apply.status, 201);
  assert.ok(apply.json.data.application_number.startsWith('SAB-2026-'));

  const dash = await api('/api/customer/dashboard', { token: customerToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.json.data.applications.length, 1);

  const track = await api(`/api/applications/track/${apply.json.data.application_number}`);
  assert.equal(track.status, 200);
  assert.equal(track.json.data.loan_slug, 'home-loan');
});

test('Agent registration -> Admin approval -> Referral -> Support Chat -> Content Admin disbursal & visibility toggle', async () => {
  // 1. Register new agent
  const agentReg = await api('/api/auth/agent/register', {
    method: 'POST',
    body: {
      name: 'Rajesh Verma',
      email: 'rajesh.dsa@example.in',
      phone: '9898776655',
      password: 'Partner@123',
      agencyName: 'Verma Capital Advisory',
      panNumber: 'BBKPV7788K',
      city: 'Thane',
      state: 'Maharashtra',
      experienceYears: 3,
    },
  });
  assert.equal(agentReg.status, 201);

  // 2. Pending agent login blocked
  const pendingLogin = await api('/api/auth/agent/login', {
    method: 'POST',
    body: { email: 'rajesh.dsa@example.in', password: 'Partner@123' },
  });
  assert.equal(pendingLogin.status, 403);
  assert.equal(pendingLogin.json.code, 'AGENT_PENDING');

  // 3. Agent Admin logs in and approves Rajesh
  const agentAdminLogin = await api('/api/auth/admin/login', {
    method: 'POST',
    body: { email: 'agentadmin@sabloanss.in', password: 'Admin@123', role: 'agent_admin' },
  });
  assert.equal(agentAdminLogin.status, 200);
  const agentAdminToken = agentAdminLogin.json.data.token;

  const overview = await api('/api/admin/agent-admin/overview?status=pending', { token: agentAdminToken });
  assert.equal(overview.status, 200);
  const rajesh = overview.json.data.agents.find((a) => a.email === 'rajesh.dsa@example.in');
  assert.ok(rajesh);

  const approve = await api(`/api/admin/agent-admin/agents/${rajesh.id}/status`, {
    method: 'PATCH',
    token: agentAdminToken,
    body: { status: 'approved', commissionRate: 2.0, verificationNotes: 'PAN & office verified' },
  });
  assert.equal(approve.status, 200);

  // 4. Approved agent can now log in, refer client, and chat
  const agentLogin = await api('/api/auth/agent/login', {
    method: 'POST',
    body: { email: 'rajesh.dsa@example.in', password: 'Partner@123' },
  });
  assert.equal(agentLogin.status, 200);
  const agentToken = agentLogin.json.data.token;

  const referral = await api('/api/agent/referrals', {
    method: 'POST',
    token: agentToken,
    body: {
      loanSlug: 'business-loan',
      applicantName: 'Kiran Logistics',
      applicantEmail: 'kiran@logistics.in',
      applicantPhone: '9811223344',
      requestedAmount: 1000000,
      tenureMonths: 36,
    },
  });
  assert.equal(referral.status, 201);
  assert.equal(referral.json.data.commission_amount, 20000); // 2.0% of 10,00,000

  const agentMsg = await api('/api/agent/chat', {
    method: 'POST',
    token: agentToken,
    body: { message: 'Please expedite Kiran Logistics GST check.' },
  });
  assert.equal(agentMsg.status, 201);

  const adminReply = await api(`/api/admin/agent-admin/chats/${rajesh.id}`, {
    method: 'POST',
    token: agentAdminToken,
    body: { message: 'Picked up for priority underwriting.' },
  });
  assert.equal(adminReply.status, 201);

  const thread = await api('/api/agent/chat', { token: agentToken });
  assert.equal(thread.json.data.length, 2);

  // 5. Content Admin disburses referral & toggles bank visibility
  const contentAdminLogin = await api('/api/auth/admin/login', {
    method: 'POST',
    body: { email: 'contentadmin@sabloanss.in', password: 'Admin@123', role: 'content_admin' },
  });
  assert.equal(contentAdminLogin.status, 200);
  const contentToken = contentAdminLogin.json.data.token;

  const disburse = await api(`/api/admin/content/applications/${referral.json.data.id}/status`, {
    method: 'PATCH',
    token: contentToken,
    body: { status: 'disbursed', adminRemarks: 'Disbursed via HDFC Business' },
  });
  assert.equal(disburse.status, 200);

  const agentDashAfter = await api('/api/agent/dashboard', { token: agentToken });
  assert.equal(agentDashAfter.json.data.stats.totalEarnings, 20000);

  // Toggle first Personal Loan bank hidden & verify public endpoint excludes it
  const adminBanks = await api('/api/admin/content/loans/personal-loan/banks', { token: contentToken });
  const initialCount = adminBanks.json.data.banks.length;
  const firstBank = adminBanks.json.data.banks[0];

  const toggleOff = await api(`/api/admin/content/banks/${firstBank.id}/toggle`, {
    method: 'PATCH',
    token: contentToken,
  });
  assert.equal(toggleOff.status, 200);
  assert.equal(toggleOff.json.data.is_visible, false);

  const publicAfterHide = await api('/api/public/loans/personal-loan');
  assert.equal(publicAfterHide.json.data.banks.length, initialCount - 1);

  // Banner CRUD smoke test
  const newBanner = await api('/api/admin/content/banners', {
    method: 'POST',
    token: contentToken,
    body: { title: 'Monsoon Special Offer', subtitle: '0% processing fee on Gold Loans' },
  });
  assert.equal(newBanner.status, 201);
  const delBanner = await api(`/api/admin/content/banners/${newBanner.json.data.id}`, {
    method: 'DELETE',
    token: contentToken,
  });
  assert.equal(delBanner.status, 200);
});

test('Career application with valid PDF upload succeeds and rejects executable MIME', async () => {
  const validForm = new FormData();
  validForm.append('fullName', 'Ankit Deshmukh');
  validForm.append('email', 'ankit.dev@example.in');
  validForm.append('phone', '9820123123');
  validForm.append('jobTitle', 'Full-Stack Node.js & React Engineer');
  validForm.append('resume', new Blob(['%PDF-1.4 dummy resume'], { type: 'application/pdf' }), 'ankit-cv.pdf');

  const okResp = await api('/api/public/careers/apply', {
    method: 'POST',
    body: validForm,
    isFormData: true,
  });
  assert.equal(okResp.status, 201);
  assert.equal(okResp.json.data.resumeUploaded, true);

  const badForm = new FormData();
  badForm.append('fullName', 'Bad Upload');
  badForm.append('email', 'bad@example.in');
  badForm.append('phone', '9820123124');
  badForm.append('resume', new Blob(['#!/bin/sh'], { type: 'application/x-sh' }), 'script.sh');

  const badResp = await api('/api/public/careers/apply', {
    method: 'POST',
    body: badForm,
    isFormData: true,
  });
  assert.equal(badResp.status, 400);
});

test('Security, normalization, rate-specific EMI, ID validation & upload cleanup regressions stay fixed', async () => {
  // 1. Register customer with +91 formatted phone -> normalized & matches OTP lookup without creating duplicate user
  const phoneReg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Vikram Joshi',
      email: 'vikram.joshi@example.in',
      phone: '+91 98201 11223',
      password: 'Password@123',
      city: 'Pune',
    },
  });
  assert.equal(phoneReg.status, 201);
  assert.equal(phoneReg.json.data.user.phone, '9820111223');

  // Unverified OTP request for unknown user does NOT create user before verification
  const preOtp = await api('/api/auth/otp/request', {
    method: 'POST',
    body: { identifier: '9876001122' },
  });
  assert.equal(preOtp.status, 200);
  const wrongOtp = await api('/api/auth/otp/verify', {
    method: 'POST',
    body: { identifier: '9876001122', otp: '111111' },
  });
  assert.equal(wrongOtp.status, 401);

  // Existing customer logging in via 10-digit phone OTP gets original account
  const phoneOtp = await api('/api/auth/otp/request', {
    method: 'POST',
    body: { identifier: '9820111223' },
  });
  assert.equal(phoneOtp.status, 200);
  const phoneVerify = await api('/api/auth/otp/verify', {
    method: 'POST',
    body: { identifier: '9820111223', otp: phoneOtp.json.data.devOtpPreview },
  });
  assert.equal(phoneVerify.status, 200);
  assert.equal(phoneVerify.json.data.user.email, 'vikram.joshi@example.in');

  // 2. Demo Google Sign-In never impersonates supplied customer email
  const googleDemo = await api('/api/auth/google', {
    method: 'POST',
    body: { demoGoogle: true, email: 'customer@sabloanss.in', name: 'Attacker' },
  });
  assert.equal(googleDemo.status, 200);
  assert.equal(googleDemo.json.data.user.email, 'google.demo@sabloanss.in');

  // 3. Loan application uses selected bank APR rather than category min_rate & rejects out-of-range tenure
  const outOfRange = await api('/api/applications', {
    method: 'POST',
    body: {
      loanSlug: 'personal-loan',
      applicantName: 'Test User',
      applicantEmail: 'range@example.in',
      applicantPhone: '9820445566',
      requestedAmount: 500000,
      tenureMonths: 240, // Personal loan max is 72 months
    },
  });
  assert.equal(outOfRange.status, 400);

  const bankApply = await api('/api/applications', {
    method: 'POST',
    body: {
      loanSlug: 'personal-loan',
      preferredBank: 'Kotak Mahindra Bank', // min rate 10.99% vs category floor 10.25%
      applicantName: 'Vikram Joshi',
      applicantEmail: 'vikram.joshi@example.in',
      applicantPhone: '9820111223',
      requestedAmount: 500000,
      tenureMonths: 36,
    },
  });
  assert.equal(bankApply.status, 201);
  // At 10.99% (not 10.25%), EMI on 5L for 36m is ~16,367 (vs 16,192 at 10.25%)
  assert.ok(bankApply.json.data.estimated_emi > 16300);

  // 4. Career apply with non-existent jobId returns 400 & deletes uploaded file
  const resumeDir = path.join(env.UPLOAD_DIR, 'resumes');
  const beforeFiles = fs.existsSync(resumeDir) ? new Set(fs.readdirSync(resumeDir)) : new Set();
  const badJobForm = new FormData();
  badJobForm.append('fullName', 'Ghost Job Applicant');
  badJobForm.append('email', 'ghost@example.in');
  badJobForm.append('phone', '9820334455');
  badJobForm.append('jobId', '999999');
  badJobForm.append('resume', new Blob(['%PDF-1.4 dummy'], { type: 'application/pdf' }), 'orphan-test.pdf');

  const badJobResp = await api('/api/public/careers/apply', {
    method: 'POST',
    body: badJobForm,
    isFormData: true,
  });
  assert.equal(badJobResp.status, 400);
  const afterFiles = fs.existsSync(resumeDir) ? fs.readdirSync(resumeDir) : [];
  assert.equal(afterFiles.filter((f) => !beforeFiles.has(f)).length, 0);

  // 5. Non-numeric route params fail 400 & invalid bank loan_slug fails 404
  const badNotif = await api('/api/customer/notifications/abc/read', {
    method: 'PATCH',
    token: phoneReg.json.data.token,
  });
  assert.equal(badNotif.status, 400);

  const adminLogin = await api('/api/auth/admin/login', {
    method: 'POST',
    body: { email: 'contentadmin@sabloanss.in', password: 'Admin@123', role: 'content_admin' },
  });
  const missingCatBank = await api('/api/admin/content/banks', {
    method: 'POST',
    token: adminLogin.json.data.token,
    body: { loan_slug: 'non-existent-slug', bank_name: 'Fake Bank' },
  });
  assert.equal(missingCatBank.status, 404);
});
