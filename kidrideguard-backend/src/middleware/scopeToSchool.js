// Middleware: enforces school-level data isolation on admin/superadmin routes.
// Must be called AFTER requireAuth.
//
// Admin:      req.schoolId is set from their JWT (fixed at login, always present).
// SuperAdmin: req.schoolId is set from ?schoolId query param, or null (sees all).
//
// Every route handler that queries Firestore must filter by req.schoolId when
// it is non-null — skipping this filter on even one handler is a data-leak bug.

function scopeToSchool(req, res, next) {
  const { role, schoolId } = req.user;

  if (role === 'superadmin') {
    // SuperAdmin may optionally scope down to one school via query param,
    // but never inherits a schoolId from the token — they don't have one.
    req.schoolId = req.query.schoolId || null;
    return next();
  }

  if (role === 'admin') {
    if (!schoolId) {
      return res.status(403).json({
        error: 'Admin account has no school assigned. Contact SuperAdmin.',
      });
    }
    req.schoolId = schoolId;
    return next();
  }

  return res.status(403).json({ error: 'Unauthorized.' });
}

module.exports = { scopeToSchool };
