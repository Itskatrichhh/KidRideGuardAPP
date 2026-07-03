const express = require('express');
const { db } = require('../config/firebase');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/user/push-token { token }
// Any logged-in role can register their device's Expo push token here.
// token can be explicitly null — that's how the client clears it when
// the user turns off push notifications in Settings.
router.post('/push-token', requireAuth, async (req, res) => {
  const { token } = req.body;
  if (token === undefined) {
    return res.status(400).json({ error: 'token is required (use null to clear).' });
  }

  try {
    await db.collection('users').doc(req.user.phone).update({ pushToken: token });
    return res.json({ message: token ? 'Push token saved.' : 'Push token cleared.' });
  } catch (err) {
    console.error('push-token save failed:', err.message);
    return res.status(500).json({ error: 'Failed to save push token.' });
  }
});

module.exports = router;
