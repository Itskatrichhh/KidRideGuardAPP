const jwt = require('jsonwebtoken');

function issueAccessToken(payload) {
  // payload: { phone, role, uid }  -- role is server-decided, NEVER trust a client-sent role.
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
  });
}

function issueRefreshToken(payload) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || '30d',
  });
}

function issueTempToken(payload) {
  // Used only in the gap between "OTP verified" and "role picked" for multi-role phones.
  // Deliberately short-lived and carries NO role — role gets attached only after selection.
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_TEMP_EXPIRY || '5m',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

// Express middleware: requires a valid access token, attaches req.user
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing auth token.' });
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// Express middleware: requires req.user.role to be one of the allowed roles.
// Use AFTER requireAuth.
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have access to this resource.' });
    }
    next();
  };
}

module.exports = {
  issueAccessToken,
  issueRefreshToken,
  issueTempToken,
  verifyAccessToken,
  verifyRefreshToken,
  requireAuth,
  requireRole,
};
