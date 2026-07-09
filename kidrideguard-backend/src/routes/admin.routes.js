const express = require('express');
const { db, admin } = require('../config/firebase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { scopeToSchool } = require('../middleware/scopeToSchool');
const { getBuses, getDrivers, getStudents, getSosAlerts, getDashboardStats } = require('../services/schoolScopedQueries');

const router = express.Router();

// All admin routes require a valid token with role === 'admin'.
// scopeToSchool then locks every query to req.user.schoolId.
router.use(requireAuth, requireRole('admin'), scopeToSchool);

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const stats = await getDashboardStats(db, req.schoolId);
    return res.json(stats);
  } catch (err) {
    console.error('admin/dashboard failed:', err.message);
    return res.status(500).json({ error: 'Failed to load dashboard.' });
  }
});

// ---------------------------------------------------------------------------
// Fleet — buses and stops
// ---------------------------------------------------------------------------

// GET /api/admin/buses
router.get('/buses', async (req, res) => {
  try {
    const buses = await getBuses(db, req.schoolId);
    return res.json({ buses });
  } catch (err) {
    console.error('admin/buses GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load buses.' });
  }
});

// POST /api/admin/buses { plateNumber, routeName, driverPhone }
router.post('/buses', async (req, res) => {
  const { plateNumber, routeName, driverPhone } = req.body;
  if (!plateNumber || !routeName) {
    return res.status(400).json({ error: 'plateNumber and routeName are required.' });
  }

  try {
    const busRef = await db.collection('buses').add({
      plateNumber,
      routeName,
      driverPhone: driverPhone || null,
      schoolId: req.schoolId,
      lastLocation: null,
      lastLocationAt: null,
    });
    return res.status(201).json({ id: busRef.id, message: 'Bus added.' });
  } catch (err) {
    console.error('admin/buses POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to add bus.' });
  }
});

// PUT /api/admin/buses/:busId { plateNumber, routeName, driverPhone }
router.put('/buses/:busId', async (req, res) => {
  const { busId } = req.params;
  const { plateNumber, routeName, driverPhone } = req.body;

  try {
    const busRef = db.collection('buses').doc(busId);
    const busDoc = await busRef.get();

    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found.' });
    if (busDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Bus does not belong to your school.' });
    }

    const updates = {};
    if (plateNumber !== undefined) updates.plateNumber = plateNumber;
    if (routeName !== undefined) updates.routeName = routeName;
    if (driverPhone !== undefined) updates.driverPhone = driverPhone;

    await busRef.update(updates);
    return res.json({ message: 'Bus updated.' });
  } catch (err) {
    console.error('admin/buses PUT failed:', err.message);
    return res.status(500).json({ error: 'Failed to update bus.' });
  }
});

// DELETE /api/admin/buses/:busId
router.delete('/buses/:busId', async (req, res) => {
  const { busId } = req.params;

  try {
    const busRef = db.collection('buses').doc(busId);
    const busDoc = await busRef.get();

    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found.' });
    if (busDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Bus does not belong to your school.' });
    }

    await busRef.delete();
    return res.json({ message: 'Bus removed.' });
  } catch (err) {
    console.error('admin/buses DELETE failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove bus.' });
  }
});

// GET /api/admin/buses/:busId/stops
router.get('/buses/:busId/stops', async (req, res) => {
  const { busId } = req.params;

  try {
    const busDoc = await db.collection('buses').doc(busId).get();
    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found.' });
    if (busDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Bus does not belong to your school.' });
    }

    const stopsSnap = await db
      .collection('buses').doc(busId).collection('stops')
      .orderBy('order').get();

    const stops = stopsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ stops });
  } catch (err) {
    console.error('admin/stops GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load stops.' });
  }
});

// POST /api/admin/buses/:busId/stops { name, lat, lng, order }
router.post('/buses/:busId/stops', async (req, res) => {
  const { busId } = req.params;
  const { name, lat, lng, order } = req.body;

  if (!name || typeof lat !== 'number' || typeof lng !== 'number' || order === undefined) {
    return res.status(400).json({ error: 'name, lat, lng, and order are required.' });
  }

  try {
    const busDoc = await db.collection('buses').doc(busId).get();
    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found.' });
    if (busDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Bus does not belong to your school.' });
    }

    const stopRef = await db
      .collection('buses').doc(busId).collection('stops')
      .add({ name, lat, lng, order, status: 'pending' });

    return res.status(201).json({ id: stopRef.id, message: 'Stop added.' });
  } catch (err) {
    console.error('admin/stops POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to add stop.' });
  }
});

// DELETE /api/admin/buses/:busId/stops/:stopId
router.delete('/buses/:busId/stops/:stopId', async (req, res) => {
  const { busId, stopId } = req.params;

  try {
    const busDoc = await db.collection('buses').doc(busId).get();
    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found.' });
    if (busDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Bus does not belong to your school.' });
    }

    await db.collection('buses').doc(busId).collection('stops').doc(stopId).delete();
    return res.json({ message: 'Stop removed.' });
  } catch (err) {
    console.error('admin/stops DELETE failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove stop.' });
  }
});

// ---------------------------------------------------------------------------
// Drivers
// ---------------------------------------------------------------------------

// GET /api/admin/drivers
router.get('/drivers', async (req, res) => {
  try {
    const drivers = await getDrivers(db, req.schoolId);
    return res.json({ drivers });
  } catch (err) {
    console.error('admin/drivers GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load drivers.' });
  }
});

// POST /api/admin/drivers { phone, name, busId }
// Provisions a driver account and optionally assigns them to a bus.
router.post('/drivers', async (req, res) => {
  const { phone, name, busId } = req.body;
  if (!phone || !name) {
    return res.status(400).json({ error: 'phone and name are required.' });
  }

  try {
    // If a bus is provided, verify it belongs to this school before doing anything.
    if (busId) {
      const busDoc = await db.collection('buses').doc(busId).get();
      if (!busDoc.exists || busDoc.data().schoolId !== req.schoolId) {
        return res.status(400).json({ error: 'Bus not found or does not belong to your school.' });
      }
    }

    const userRef = db.collection('users').doc(phone);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      const existing = userDoc.data();
      if (existing.roles?.includes('driver')) {
        return res.status(409).json({ error: 'This phone is already registered as a driver.' });
      }
      await userRef.update({
        roles: admin.firestore.FieldValue.arrayUnion('driver'),
        schoolId: req.schoolId,
      });
    } else {
      await userRef.set({
        name,
        roles: ['driver'],
        schoolId: req.schoolId,
      });
    }

    // Assign driver to bus — update bus.driverPhone so driver routes can look up their bus.
    if (busId) {
      await db.collection('buses').doc(busId).update({ driverPhone: phone });
    }

    return res.status(201).json({ message: 'Driver provisioned.' });
  } catch (err) {
    console.error('admin/drivers POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to provision driver.' });
  }
});

// DELETE /api/admin/drivers/:phone
// Removes 'driver' role from the user. Does not delete the doc — they may
// have other roles (e.g. parent).
router.delete('/drivers/:phone', async (req, res) => {
  const { phone } = req.params;

  try {
    const userRef = db.collection('users').doc(phone);
    const userDoc = await userRef.get();

    if (!userDoc.exists) return res.status(404).json({ error: 'Driver not found.' });
    if (userDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Driver does not belong to your school.' });
    }

    await userRef.update({
      roles: admin.firestore.FieldValue.arrayRemove('driver'),
    });

    return res.json({ message: 'Driver role removed.' });
  } catch (err) {
    console.error('admin/drivers DELETE failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove driver.' });
  }
});

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

// GET /api/admin/students
router.get('/students', async (req, res) => {
  try {
    const students = await getStudents(db, req.schoolId);
    return res.json({ students });
  } catch (err) {
    console.error('admin/students GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load students.' });
  }
});

// POST /api/admin/students { name, busId, stopId, parentPhone }
router.post('/students', async (req, res) => {
  const { name, busId, stopId, parentPhone } = req.body;
  if (!name || !busId || !parentPhone) {
    return res.status(400).json({ error: 'name, busId, and parentPhone are required.' });
  }

  try {
    // Verify bus belongs to this school.
    const busDoc = await db.collection('buses').doc(busId).get();
    if (!busDoc.exists || busDoc.data().schoolId !== req.schoolId) {
      return res.status(400).json({ error: 'Bus not found or does not belong to your school.' });
    }

    // Reject if parent phone has no registered account.
    // Parent provisioning is handled separately — do not auto-create here.
    const parentDoc = await db.collection('users').doc(parentPhone).get();
    if (!parentDoc.exists) {
      return res.status(400).json({
        error: 'Parent not registered. Have them sign up first before assigning a student.',
      });
    }

    const studentRef = await db.collection('students').add({
      name,
      busId,
      stopId: stopId || null,
      parentPhone,
      schoolId: req.schoolId,
      status: 'active',
    });

    return res.status(201).json({ id: studentRef.id, message: 'Student added.' });
  } catch (err) {
    console.error('admin/students POST failed:', err.message);
    return res.status(500).json({ error: 'Failed to add student.' });
  }
});

// PUT /api/admin/students/:studentId { busId, stopId }
router.put('/students/:studentId', async (req, res) => {
  const { studentId } = req.params;
  const { busId, stopId } = req.body;

  try {
    const studentRef = db.collection('students').doc(studentId);
    const studentDoc = await studentRef.get();

    if (!studentDoc.exists) return res.status(404).json({ error: 'Student not found.' });
    if (studentDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Student does not belong to your school.' });
    }

    if (busId) {
      const busDoc = await db.collection('buses').doc(busId).get();
      if (!busDoc.exists || busDoc.data().schoolId !== req.schoolId) {
        return res.status(400).json({ error: 'Bus not found or does not belong to your school.' });
      }
    }

    const updates = {};
    if (busId !== undefined) updates.busId = busId;
    if (stopId !== undefined) updates.stopId = stopId;

    await studentRef.update(updates);
    return res.json({ message: 'Student updated.' });
  } catch (err) {
    console.error('admin/students PUT failed:', err.message);
    return res.status(500).json({ error: 'Failed to update student.' });
  }
});

// DELETE /api/admin/students/:studentId
router.delete('/students/:studentId', async (req, res) => {
  const { studentId } = req.params;

  try {
    const studentRef = db.collection('students').doc(studentId);
    const studentDoc = await studentRef.get();

    if (!studentDoc.exists) return res.status(404).json({ error: 'Student not found.' });
    if (studentDoc.data().schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Student does not belong to your school.' });
    }

    await studentRef.delete();
    return res.json({ message: 'Student removed.' });
  } catch (err) {
    console.error('admin/students DELETE failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove student.' });
  }
});

// ---------------------------------------------------------------------------
// SOS alerts
// ---------------------------------------------------------------------------

// GET /api/admin/sos ?status=active|acknowledged|resolved
router.get('/sos', async (req, res) => {
  const { status } = req.query;
  try {
    const alerts = await getSosAlerts(db, req.schoolId, status || null);
    return res.json({ alerts });
  } catch (err) {
    console.error('admin/sos GET failed:', err.message);
    return res.status(500).json({ error: 'Failed to load SOS alerts.' });
  }
});

// POST /api/admin/sos/:alertId/acknowledge { notes? }
router.post('/sos/:alertId/acknowledge', async (req, res) => {
  const { alertId } = req.params;
  const { notes } = req.body;

  try {
    const alertRef = db.collection('sosAlerts').doc(alertId);
    const alertDoc = await alertRef.get();

    if (!alertDoc.exists) return res.status(404).json({ error: 'Alert not found.' });

    const alertData = alertDoc.data();
    if (alertData.schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Alert does not belong to your school.' });
    }
    if (alertData.status !== 'active') {
      return res.status(400).json({ error: 'Alert is already acknowledged or resolved.' });
    }

    await alertRef.update({
      status: 'acknowledged',
      acknowledgedBy: req.user.phone,
      acknowledgedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(notes ? { notes } : {}),
    });

    // Tell the driver their SOS was seen so they're not left in the dark.
    if (alertData.busId) {
      req.app.get('io')?.to(`bus:${alertData.busId}`).emit('sos:acknowledged', {
        alertId,
        acknowledgedBy: req.user.phone,
      });
    }

    return res.json({ message: 'Alert acknowledged.' });
  } catch (err) {
    console.error('admin/sos/acknowledge failed:', err.message);
    return res.status(500).json({ error: 'Failed to acknowledge alert.' });
  }
});

// POST /api/admin/sos/:alertId/resolve { notes? }
router.post('/sos/:alertId/resolve', async (req, res) => {
  const { alertId } = req.params;
  const { notes } = req.body;

  try {
    const alertRef = db.collection('sosAlerts').doc(alertId);
    const alertDoc = await alertRef.get();

    if (!alertDoc.exists) return res.status(404).json({ error: 'Alert not found.' });

    const alertData = alertDoc.data();
    if (alertData.schoolId !== req.schoolId) {
      return res.status(403).json({ error: 'Alert does not belong to your school.' });
    }
    if (alertData.status === 'resolved') {
      return res.status(400).json({ error: 'Alert is already resolved.' });
    }

    await alertRef.update({
      status: 'resolved',
      resolvedBy: req.user.phone,
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(notes ? { notes } : {}),
    });

    if (alertData.busId) {
      req.app.get('io')?.to(`bus:${alertData.busId}`).emit('sos:resolved', { alertId });
    }

    return res.json({ message: 'Alert resolved.' });
  } catch (err) {
    console.error('admin/sos/resolve failed:', err.message);
    return res.status(500).json({ error: 'Failed to resolve alert.' });
  }
});

module.exports = router;
