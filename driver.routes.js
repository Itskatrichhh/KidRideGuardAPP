const express = require('express');
const { db, admin } = require('../config/firebase');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Everything below requires a valid token AND role === 'driver'.
router.use(requireAuth, requireRole('driver'));

// GET /api/driver/today — bus assignment, route name, and stop list for today
router.get('/today', async (req, res) => {
  const { phone } = req.user;

  try {
    const busQuery = await db.collection('buses').where('driverPhone', '==', phone).limit(1).get();

    if (busQuery.empty) {
      return res.status(404).json({ error: 'No bus assigned to this driver yet.' });
    }

    const busDoc = busQuery.docs[0];
    const bus = { id: busDoc.id, ...busDoc.data() };

    const stopsSnap = await db
      .collection('buses')
      .doc(busDoc.id)
      .collection('stops')
      .orderBy('order')
      .get();

    const stops = stopsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    return res.json({ bus, stops });
  } catch (err) {
    console.error('driver/today failed:', err.message);
    return res.status(500).json({ error: 'Failed to load today\u2019s route.' });
  }
});

// GET /api/driver/roster — students assigned to this driver's bus
router.get('/roster', async (req, res) => {
  const { phone } = req.user;

  try {
    const busQuery = await db.collection('buses').where('driverPhone', '==', phone).limit(1).get();
    if (busQuery.empty) {
      return res.status(404).json({ error: 'No bus assigned to this driver yet.' });
    }
    const busId = busQuery.docs[0].id;

    const studentsSnap = await db.collection('students').where('busId', '==', busId).get();
    const students = studentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    return res.json({ students });
  } catch (err) {
    console.error('driver/roster failed:', err.message);
    return res.status(500).json({ error: 'Failed to load roster.' });
  }
});

// POST /api/driver/stop/:stopId/arrived
router.post('/stop/:stopId/arrived', async (req, res) => {
  const { phone } = req.user;
  const { stopId } = req.params;

  try {
    const busQuery = await db.collection('buses').where('driverPhone', '==', phone).limit(1).get();
    if (busQuery.empty) {
      return res.status(404).json({ error: 'No bus assigned to this driver.' });
    }
    const busId = busQuery.docs[0].id;

    await db
      .collection('buses')
      .doc(busId)
      .collection('stops')
      .doc(stopId)
      .update({
        status: 'arrived',
        arrivedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // Parents subscribed to this stop get notified via the socket layer separately
    // (see sockets/locationSocket.js) — kept out of this REST handler on purpose.

    return res.json({ message: 'Stop marked as arrived.' });
  } catch (err) {
    console.error('mark arrived failed:', err.message);
    return res.status(500).json({ error: 'Failed to update stop status.' });
  }
});

// POST /api/driver/sos { lat, lng }
router.post('/sos', async (req, res) => {
  const { phone } = req.user;
  const { lat, lng } = req.body;

  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ error: 'lat and lng are required.' });
  }

  try {
    const busQuery = await db.collection('buses').where('driverPhone', '==', phone).limit(1).get();
    const busDoc = busQuery.empty ? null : busQuery.docs[0];
    const busId = busDoc ? busDoc.id : null;
    const schoolId = busDoc ? (busDoc.data().schoolId || null) : null;

    const sosRef = await db.collection('sosAlerts').add({
      driverPhone: phone,
      busId,
      schoolId, // enables admin-side scoping without a secondary lookup
      location: { lat, lng },
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Real-time push to admin dashboards happens over the socket layer,
    // triggered from here via the shared io instance (wired in server.js).
    req.app.get('io')?.to('admins').emit('sos:new', { id: sosRef.id, busId, location: { lat, lng } });

    return res.json({ message: 'SOS sent.', id: sosRef.id });
  } catch (err) {
    console.error('sos failed:', err.message);
    return res.status(500).json({ error: 'Failed to send SOS. Try calling admin directly.' });
  }
});

// ---------------------------------------------------------------------------
// Trips
// ---------------------------------------------------------------------------

// POST /api/driver/trip/start
// Creates a new trip for today and resets all stop statuses to 'pending'.
router.post('/trip/start', async (req, res) => {
  const { phone } = req.user;
  const today = new Date().toISOString().split('T')[0];

  try {
    const busQuery = await db.collection('buses').where('driverPhone', '==', phone).limit(1).get();
    if (busQuery.empty) return res.status(404).json({ error: 'No bus assigned to this driver.' });
    const busDoc = busQuery.docs[0];
    const busId = busDoc.id;

    // Prevent duplicate active trips
    const existing = await db.collection('trips')
      .where('driverPhone', '==', phone)
      .where('date', '==', today)
      .where('status', '==', 'active')
      .limit(1).get();
    if (!existing.empty) {
      return res.status(409).json({ error: 'A trip is already active.', tripId: existing.docs[0].id });
    }

    // Reset stop statuses so the route is fresh for this trip
    const stopsSnap = await db.collection('buses').doc(busId).collection('stops').get();
    const batch = db.batch();
    stopsSnap.docs.forEach((doc) => {
      batch.update(doc.ref, { status: 'pending', arrivedAt: null });
    });

    const tripRef = db.collection('trips').doc();
    batch.set(tripRef, {
      busId,
      driverPhone: phone,
      date: today,
      startedAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'active',
    });

    await batch.commit();
    return res.status(201).json({ tripId: tripRef.id, message: 'Trip started.' });
  } catch (err) {
    console.error('trip/start failed:', err.message);
    return res.status(500).json({ error: 'Failed to start trip.' });
  }
});

// POST /api/driver/trip/end
router.post('/trip/end', async (req, res) => {
  const { phone } = req.user;
  const today = new Date().toISOString().split('T')[0];

  try {
    const tripQuery = await db.collection('trips')
      .where('driverPhone', '==', phone)
      .where('date', '==', today)
      .where('status', '==', 'active')
      .limit(1).get();

    if (tripQuery.empty) return res.status(404).json({ error: 'No active trip to end.' });

    await tripQuery.docs[0].ref.update({
      status: 'completed',
      endedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.json({ message: 'Trip ended.' });
  } catch (err) {
    console.error('trip/end failed:', err.message);
    return res.status(500).json({ error: 'Failed to end trip.' });
  }
});

// GET /api/driver/trip/current
// Returns today's active trip (or most recent completed trip today) + attendance records.
router.get('/trip/current', async (req, res) => {
  const { phone } = req.user;
  const today = new Date().toISOString().split('T')[0];

  try {
    // Try active first
    let tripDoc = null;
    const activeQuery = await db.collection('trips')
      .where('driverPhone', '==', phone)
      .where('date', '==', today)
      .where('status', '==', 'active')
      .limit(1).get();

    if (!activeQuery.empty) {
      tripDoc = activeQuery.docs[0];
    } else {
      const completedQuery = await db.collection('trips')
        .where('driverPhone', '==', phone)
        .where('date', '==', today)
        .where('status', '==', 'completed')
        .limit(1).get();
      if (!completedQuery.empty) tripDoc = completedQuery.docs[0];
    }

    if (!tripDoc) return res.json({ trip: null, attendance: [] });

    const trip = { id: tripDoc.id, ...tripDoc.data() };
    const attendanceSnap = await db.collection('trips').doc(trip.id).collection('attendance').get();
    const attendance = attendanceSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    return res.json({ trip, attendance });
  } catch (err) {
    console.error('trip/current failed:', err.message);
    return res.status(500).json({ error: 'Failed to load current trip.' });
  }
});

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

// POST /api/driver/attendance { studentId, status: 'present' | 'absent' }
router.post('/attendance', async (req, res) => {
  const { phone } = req.user;
  const { studentId, status } = req.body;
  const today = new Date().toISOString().split('T')[0];

  if (!studentId || !['present', 'absent'].includes(status)) {
    return res.status(400).json({ error: 'studentId and status (present/absent) are required.' });
  }

  try {
    const tripQuery = await db.collection('trips')
      .where('driverPhone', '==', phone)
      .where('date', '==', today)
      .where('status', '==', 'active')
      .limit(1).get();

    if (tripQuery.empty) {
      return res.status(404).json({ error: 'No active trip. Start a trip first from the Route tab.' });
    }

    const tripId = tripQuery.docs[0].id;
    const studentDoc = await db.collection('students').doc(studentId).get();
    if (!studentDoc.exists) return res.status(404).json({ error: 'Student not found.' });

    await db.collection('trips').doc(tripId).collection('attendance').doc(studentId).set({
      studentId,
      studentName: studentDoc.data().name,
      status,
      markedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.json({ message: 'Attendance marked.' });
  } catch (err) {
    console.error('attendance failed:', err.message);
    return res.status(500).json({ error: 'Failed to mark attendance.' });
  }
});

module.exports = router;
