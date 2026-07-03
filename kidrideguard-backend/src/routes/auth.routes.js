const express = require('express');
const rateLimit = require('express-rate-limit');
const { db } = require('../config/firebase');
const otpService = require('../services/otpService');
const {
  issueAccessToken,
  issueRefreshToken,
  issueTempToken,
  verifyAccessToken,
  verifyRefreshToken,
} = require('../middleware/auth');

const router = express.Router();

// Prevents someone from spamming OTP requests to rack up your MSG91 bill.
const otpRequestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 3, // 3 OTP requests per phone-adjacent IP per window
  message: { error: 'Too many OTP requests. Try again in a few minutes.' },
});

const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian 10-digit mobile numbers

// POST /api/auth/otp/request { phone }
router.post('/otp/request', otpRequestLimiter, async (req, res) => {
  const { phone } = req.body;

  if (!phone || !PHONE_REGEX.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
  }

  try {
    await otpService.requestOtp(phone);
    return res.json({ message: 'OTP sent.' });
  } catch (err) {
    console.error('OTP request failed:', err.message);
    return res.status(500).json({ error: 'Failed to send OTP. Try again.' });
  }
});

// POST /api/auth/otp/verify { phone, otp }
router.post('/otp/verify', async (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone and OTP are required.' });
  }

  try {
    const result = await otpService.verifyOtp(phone, otp);
    if (!result.valid) {
      return res.status(400).json({ error: result.reason });
    }

    // OTP is valid — phone ownership is proven. Role is NOT decided by anything
    // the client sent. Look up what this phone is actually authorized for.
    const userDoc = await db.collection('users').doc(phone).get();

    if (!userDoc.exists) {
      return res.status(403).json({
        error: 'This number is not registered. Contact your school admin to be added.',
      });
    }

    const userData = userDoc.data();
    const roles = userData.roles || []; // e.g. ['driver'] or ['admin', 'parent']

    if (roles.length === 0) {
      return res.status(403).json({ error: 'No role assigned to this number yet.' });
    }

    if (roles.length === 1) {
      // Only one role — log straight in, no extra screen needed.
      const role = roles[0];
      // SuperAdmin is not scoped to a school; every other role carries schoolId.
      const schoolId = role !== 'superadmin' ? (userData.schoolId || null) : null;
      const payload = { phone, role, uid: phone, ...(schoolId ? { schoolId } : {}) };
      const accessToken = issueAccessToken(payload);
      const refreshToken = issueRefreshToken(payload);
      return res.json({
        accessToken,
        refreshToken,
        role,
        name: userData.name || null,
      });
    }

    // Multiple roles — client must pick one next. Temp token proves phone
    // ownership only; it carries no role and expires quickly.
    const tempToken = issueTempToken({ phone });
    return res.json({ tempToken, roles, name: userData.name || null });
  } catch (err) {
    console.error('OTP verify failed:', err.message);
    return res.status(500).json({ error: 'Verification failed. Try again.' });
  }
});

// POST /api/auth/role/select { tempToken, role }
router.post('/role/select', async (req, res) => {
  const { tempToken, role } = req.body;

  if (!tempToken || !role) {
    return res.status(400).json({ error: 'tempToken and role are required.' });
  }

  let payload;
  try {
    payload = verifyAccessToken(tempToken); // temp tokens are signed with the same secret
  } catch (err) {
    return res.status(401).json({ error: 'Session expired. Verify OTP again.' });
  }

  const { phone } = payload;

  const userDoc = await db.collection('users').doc(phone).get();
  if (!userDoc.exists) {
    return res.status(403).json({ error: 'User not found.' });
  }

  const userData = userDoc.data();
  const roles = userData.roles || [];
  if (!roles.includes(role)) {
    // Client tried to select a role the phone doesn't actually have. Reject.
    return res.status(403).json({ error: 'You are not authorized for that role.' });
  }

  const schoolId = role !== 'superadmin' ? (userData.schoolId || null) : null;
  const payload = { phone, role, uid: phone, ...(schoolId ? { schoolId } : {}) };
  const accessToken = issueAccessToken(payload);
  const refreshToken = issueRefreshToken(payload);
  return res.json({ accessToken, refreshToken, role });
});

// POST /api/auth/refresh { refreshToken }
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required.' });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const accessToken = issueAccessToken({
      phone: payload.phone,
      role: payload.role,
      uid: payload.uid,
      ...(payload.schoolId ? { schoolId: payload.schoolId } : {}),
    });
    return res.json({ accessToken });
  } catch (err) {
    return res.status(401).json({ error: 'Refresh token invalid or expired. Log in again.' });
  }
});

module.exports = router;
