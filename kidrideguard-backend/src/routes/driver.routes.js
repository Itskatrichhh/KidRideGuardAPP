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

module.exports = router;
