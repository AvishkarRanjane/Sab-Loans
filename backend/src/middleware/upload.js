const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { put } = require('@vercel/blob');
const env = require('../config/env');

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_MEDIA_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const memoryStorage = multer.memoryStorage();

const uploadResume = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_RESUME_MIMES.has(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error('Only PDF, DOC, and DOCX resume files are allowed.');
    err.statusCode = 400;
    return cb(err);
  },
});

const uploadMedia = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MEDIA_MIMES.has(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error('Only PNG, JPG, and WEBP image files are allowed.');
    err.statusCode = 400;
    return cb(err);
  },
});

function buildSafeFilename(file, kind) {
  const ext = path.extname(file?.originalname || '').toLowerCase();
  const allowedExts = kind === 'resumes' ? ['.pdf', '.doc', '.docx'] : ['.png', '.jpg', '.jpeg', '.webp'];
  const fallbackExt = kind === 'resumes' ? '.pdf' : '.png';
  const safeExt = allowedExts.includes(ext) ? ext : fallbackExt;
  const prefix = kind === 'resumes' ? 'resume' : 'media';
  const token = crypto.randomBytes(12).toString('hex');
  return `${prefix}-${Date.now()}-${token}${safeExt}`;
}

async function persistUploadedFile(file, kind = 'media') {
  if (!file || !file.buffer) {
    throw new Error('Uploaded file buffer is empty.');
  }

  const folder = kind === 'resumes' ? 'resumes' : 'media';
  const safeName = buildSafeFilename(file, folder);

  if (env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${folder}/${safeName}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype || undefined,
      addRandomSuffix: true,
      token: env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }

  const destDir = path.join(env.UPLOAD_DIR, folder);
  await fs.promises.mkdir(destDir, { recursive: true });
  await fs.promises.writeFile(path.join(destDir, safeName), file.buffer);
  return `/uploads/${folder}/${safeName}`;
}

module.exports = {
  uploadResume,
  uploadMedia,
  persistUploadedFile,
};
