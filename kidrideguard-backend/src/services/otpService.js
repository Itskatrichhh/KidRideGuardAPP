const crypto = require('crypto');
const { db } = require('../config/firebase');
const { sendOtpSms } = require('./msg91');

const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6', 10);
const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10);
const OTP_MAX_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10);

function generateOtp() {
  const max = 10 ** OTP_LENGTH;
  const num = crypto.randomInt(0, max);
  return num.toString().padStart(OTP_LENGTH, '0');
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

/**
 * Generates an OTP, stores its HASH (never the plaintext code) in Firestore
 * with an expiry and attempt counter, and sends it via SMS.
 */
async function requestOtp(phone) {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000;

  await db.collection('otps').doc(phone).set({
    otpHash,
    expiresAt,
    attempts: 0,
    createdAt: Date.now(),
  });

  await sendOtpSms(phone, otp);

  return { expiresAt };
}

/**
 * Verifies a submitted OTP against the stored hash.
 * Returns { valid: boolean, reason?: string }
 */
async function verifyOtp(phone, submittedOtp) {
  const ref = db.collection('otps').doc(phone);
  const snap = await ref.get();

  if (!snap.exists) {
    return { valid: false, reason: 'No OTP was requested for this number.' };
  }

  const data = snap.data();

  if (Date.now() > data.expiresAt) {
    await ref.delete();
    return { valid: false, reason: 'OTP expired. Request a new one.' };
  }

  if (data.attempts >= OTP_MAX_ATTEMPTS) {
    await ref.delete();
    return { valid: false, reason: 'Too many incorrect attempts. Request a new OTP.' };
  }

  const submittedHash = hashOtp(submittedOtp);
  if (submittedHash !== data.otpHash) {
    await ref.update({ attempts: data.attempts + 1 });
    return { valid: false, reason: 'Incorrect OTP.' };
  }

  // Valid — consume it so it can't be reused.
  await ref.delete();
  return { valid: true };
}

module.exports = { requestOtp, verifyOtp };
