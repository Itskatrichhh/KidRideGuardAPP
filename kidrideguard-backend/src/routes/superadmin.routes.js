const express = require('express');
const { db, admin } = require('../config/firebase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { scopeToSchool } = require('../middleware/scopeToSchool');
const { getBuses, getSosAlerts } = require('../services/schoolScopedQueries');

const router = express.Router();

// All superadmin routes require role === 'superadmin'.
// scopeToSchool sets req.schoolId from ?schoolId query param (or null = all schools).
router.use(requireAuth, requireRole('superadmin'), scopeToSchool);

// ---------------------------------------------------------------------------
// Schools
// ---------------------------------------------------------------------------

// GET /api/superadmin/schools
router.get('/schools', async (req, res) => {
  try {
    const snap = await db.collection('schools').orderBy('createdAt', 'desc').get();
    const schools = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ schools });
  } catch (err) {
    console.error('superadmin/schools GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load schools.' });
  }
});

// POST /api/superadmin/schools { name, address, contactPhone, contactEmail }
router.post('/schools', async (req, res) => {
  const { name, address, contactPhone, contactEmail } = req.body;
  if (!name || !address || !contactPhone || !contactEmail) {
    return res.status(400).json({ error: 'name, address, contactPhone, and contactEmail are required.' });
  }

  try {
    const schoolRef = await db.collection('schools').add({
      name,
      address,
      contactPhone,
      contactEmail,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      createdBy: req.user.phone,
    });
    return res.status(201).json({ id: schoolRef.id, message: 'School registered.' });
  } catch (err) {
    console.error('superadmin/schools POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to register school.' });
  }
});

// GET /api/superadmin/schools/:schoolId — detail view with stats
router.get('/schools/:schoolId', async (req, res) => {
  const { schoolId } = req.params;

  try {
    const schoolDoc = await db.collection('schools').doc(schoolId).get();
    if (!schoolDoc.exists) return res.status(404).json({ error: 'School not found.' });

    const [busesSnap, studentsSnap, driversSnap] = await Promise.all([
      db.collection('buses').where('schoolId', '==', schoolId).get(),
      db.collection('students').where('schoolId', '==', schoolId).get(),
      db.collection('users')
        .where('roles', 'array-contains', 'driver')
        .where('schoolId', '==', schoolId)
        .get(),
    ]);

    return res.json({
      school: { id: schoolDoc.id, ...schoolDoc.data() },
      stats: {
        totalBuses: busesSnap.size,
        totalStudents: studentsSnap.size,
        totalDrivers: driversSnap.size,
      },
    });
  } catch (err) {
    console.error('superadmin/schools/:id GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load school details.' });
  }
});

// PUT /api/superadmin/schools/:schoolId { name, address, contactPhone, contactEmail }
router.put('/schools/:schoolId', async (req, res) => {
  const { schoolId } = req.params;
  const { name, address, contactPhone, contactEmail } = req.body;

  try {
    const schoolRef = db.collection('schools').doc(schoolId);
    const schoolDoc = await schoolRef.get();
    if (!schoolDoc.exists) return res.status(404).json({ error: 'School not found.' });

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (address !== undefined) updates.address = address;
    if (contactPhone !== undefined) updates.contactPhone = contactPhone;
    if (contactEmail !== undefined) updates.contactEmail = contactEmail;

    await schoolRef.update(updates);
    return res.json({ message: 'School updated.' });
  } catch (err) {
    console.error('superadmin/schools PUT failed:', err.message);
    return res.status(500).json({ error: 'Failed to update school.' });
  }
});

// PATCH /api/superadmin/schools/:schoolId/status { status: 'active' | 'suspended' }
router.patch('/schools/:schoolId/status', async (req, res) => {
  const { schoolId } = req.params;
  const { status } = req.body;

  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: "status must be 'active' or 'suspended'." });
  }

  try {
    const schoolRef = db.collection('schools').doc(schoolId);
    const schoolDoc = await schoolRef.get();
    if (!schoolDoc.exists) return res.status(404).json({ error: 'School not found.' });

    await schoolRef.update({ status });
    return res.json({ message: `School ${status}.` });
  } catch (err) {
    console.error('superadmin/schools/status PATCH failed:', err.message);
    return res.status(500).json({ error: 'Failed to update school status.' });
  }
});

// ---------------------------------------------------------------------------
// Admins
// ---------------------------------------------------------------------------

// GET /api/superadmin/admins ?schoolId=
router.get('/admins', async (req, res) => {
  try {
    let q = db.collection('users').where('roles', 'array-contains', 'admin');
    if (req.schoolId) q = q.where('schoolId', '==', req.schoolId);
    const snap = await q.get();
    const admins = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ admins });
  } catch (err) {
    console.error('superadmin/admins GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load admins.' });
  }
});

// POST /api/superadmin/admins { phone, name, schoolId }
router.post('/admins', async (req, res) => {
  const { phone, name, schoolId } = req.body;
  if (!phone || !name || !schoolId) {
    return res.status(400).json({ error: 'phone, name, and schoolId are required.' });
  }

  try {
    // Verify the school exists before assigning an admin to it.
    const schoolDoc = await db.collection('schools').doc(schoolId).get();
    if (!schoolDoc.exists) {
      return res.status(400).json({ error: 'School not found. Register the school first.' });
    }

    const userRef = db.collection('users').doc(phone);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      if (userDoc.data().roles?.includes('admin')) {
        return res.status(409).json({ error: 'This phone is already registered as an admin.' });
      }
      await userRef.update({
        roles: admin.firestore.FieldValue.arrayUnion('admin'),
        schoolId,
      });
    } else {
      await userRef.set({ name, roles: ['admin'], schoolId });
    }

    return res.status(201).json({ message: 'Admin provisioned.' });
  } catch (err) {
    console.error('superadmin/admins POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to provision admin.' });
  }
});

// DELETE /api/superadmin/admins/:phone
router.delete('/admins/:phone', async (req, res) => {
  const { phone } = req.params;

  try {
    const userRef = db.collection('users').doc(phone);
    const userDoc = await userRef.get();

    if (!userDoc.exists) return res.status(404).json({ error: 'Admin not found.' });

    await userRef.update({
      roles: admin.firestore.FieldValue.arrayRemove('admin'),
    });

    return res.json({ message: 'Admin role removed.' });
  } catch (err) {
    console.error('superadmin/admins DELETE failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove admin.' });
  }
});

// ---------------------------------------------------------------------------
// Cross-school views (SuperAdmin only — no schoolId filter enforced here
// since scopeToSchool already set req.schoolId from ?schoolId param, which
// is optional for superadmin)
// ---------------------------------------------------------------------------

// GET /api/superadmin/buses ?schoolId=
router.get('/buses', async (req, res) => {
  try {
    const buses = await getBuses(db, req.schoolId);
    return res.json({ buses });
  } catch (err) {
    console.error('superadmin/buses GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load buses.' });
  }
});

// GET /api/superadmin/sos ?schoolId= ?status=
router.get('/sos', async (req, res) => {
  const { status } = req.query;
  try {
    const alerts = await getSosAlerts(db, req.schoolId, status || null);
    return res.json({ alerts });
  } catch (err) {
    console.error('superadmin/sos GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load SOS alerts.' });
  }
});

// GET /api/superadmin/activity
// Returns a synthetic activity feed from recent SOS alerts + school registrations.
// Not a dedicated audit log collection — if a proper audit trail is needed later,
// add an activityLogs collection and write to it on key events.
router.get('/activity', async (req, res) => {
  try {
    const [sosSnap, schoolsSnap] = await Promise.all([
      db.collection('sosAlerts').orderBy('createdAt', 'desc').limit(20).get(),
      db.collection('schools').orderBy('createdAt', 'desc').limit(10).get(),
    ]);

    const sosEvents = sosSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type: 'sos',
        action: `SOS ${data.status}`,
        target: data.busId ? `Bus ${data.busId}` : 'Unknown bus',
        schoolId: data.schoolId || null,
        time: data.createdAt,
      };
    });

    const schoolEvents = schoolsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type: 'school',
        action: 'School registered',
        target: data.name,
        schoolId: d.id,
        time: data.createdAt,
      };
    });

    // Merge and sort by time descending (Firestore timestamps are comparable).
    const logs = [...sosEvents, ...schoolEvents].sort((a, b) => {
      const tA = a.time?.toMillis?.() ?? 0;
      const tB = b.time?.toMillis?.() ?? 0;
      return tB - tA;
    });

    return res.json({ logs });
  } catch (err) {
    console.error('superadmin/activity GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load activity.' });
  }
});

module.exports = router;
