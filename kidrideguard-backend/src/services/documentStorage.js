const multer = require('multer');
const { bucket } = require('../config/firebase');

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

// Shared multer instance for all document upload routes — files are held in
// memory only long enough to stream straight into Firebase Storage.
const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Only PDF, JPG, and PNG files are allowed.'));
    }
    cb(null, true);
  },
});

// Uploads a buffer to `storagePath` and returns the metadata to persist on
// the owning Firestore doc. Storage paths are kept private — callers must
// go through getSignedDocumentUrl() to read them back.
async function saveDocument(storagePath, file) {
  const blob = bucket.file(storagePath);
  await blob.save(file.buffer, {
    contentType: file.mimetype,
    resumable: false,
  });
  return {
    path: storagePath,
    fileName: file.originalname,
    contentType: file.mimetype,
    uploadedAt: new Date().toISOString(),
  };
}

async function deleteDocument(storagePath) {
  await bucket.file(storagePath).delete({ ignoreNotFound: true });
}

// Signed URLs expire — generate fresh on every read rather than storing one.
async function getSignedDocumentUrl(storagePath) {
  const [url] = await bucket.file(storagePath).getSignedUrl({
    action: 'read',
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes
  });
  return url;
}

module.exports = { uploadDocument, saveDocument, deleteDocument, getSignedDocumentUrl };
