const express = require('express');
const { db } = require('../config/firebase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { distanceKm } = require('../services/tripHelpers');

const router = express.Router();

router.use(requireAuth, requireRole('parent'));

// Loads a student doc AND verifies it belongs to the logged-in parent.
// Every route below that takes a studentId calls this first — this is the
// check that stops one parent from viewing another parent's child by
// guessing or reusing a studentId.
async function getOwnedStudent(studentId, parentPhone) {
  const doc = await db.collection('students').doc(studentId).get();
  if (!doc.exists) return { error: 404, message: 'Student not found.' };
  const student = { id: doc.id, ...doc.data() };
  if (student.parentPhone !== parentPhone) {
    return { error: 403, message: 'This student is not linked to your account.' };
  }
  return { student };
}

// GET /api/parent/children — every student linked to this parent's phone
router.get('/children', async (req, res) => {
  try {
    const snap = await db.collection('students').where('parentPhone', '==', req.user.phone).get();
    const students = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ students });
  } catch (err) {
    console.error('parent/children failed:', err.message);
    return res.status(500).json({ error: 'Failed to load children.' });
  }
});

// GET /api/parent/child/:studentId/today — live-ish status for one child's bus
router.get('/child/:studentId/today', async (req, res) => {
  const { studentId } = req.params;

  try {
    const result = await getOwnedStudent(studentId, req.user.phone);
    if (result.error) return res.status(result.error).json({ error: result.message });
    const { student } = result;

    const busDoc = await db.collection('buses').doc(student.busId).get();
    if (!busDoc.exists) return res.status(404).json({ error: 'Bus not found for this student.' });
    const bus = { id: busDoc.id, ...busDoc.data() };

    const stopDoc = student.stopId
      ? await db.collection('buses').doc(bus.id).collection('stops').doc(student.stopId).get()
      : null;
    const stop = stopDoc?.exists ? { id: stopDoc.id, ...stopDoc.data() } : null;

    // Whichever trip is currently in_progress for this bus, if any.
    // trips collection: { busId, status: 'in_progress'|'completed', type: 'morning'|'afternoon', date }
    const tripSnap = await db
      .collection('trips')
      .where('busId', '==', bus.id)
      .where('status', '==', 'in_progress')
      .limit(1)
      .get();
    const activeTrip = tripSnap.empty ? null : { id: tripSnap.docs[0].id, ...tripSnap.docs[0].data() };

    let distanceToStopKm = null;
    if (stop && bus.lastLocation) {
      distanceToStopKm = distanceKm(
        bus.lastLocation.lat, bus.lastLocation.lng,
        stop.lat, stop.lng
      );
    }

    let driverName = null;
    if (bus.driverPhone) {
      const driverDoc = await db.collection('users').doc(bus.driverPhone).get();
      driverName = driverDoc.exists ? driverDoc.data().name : null;
    }

    return res.json({ student, bus: { ...bus, driverName }, stop, activeTrip, distanceToStopKm });
  } catch (err) {
    console.error('parent/child/today failed:', err.message);
    return res.status(500).json({ error: 'Failed to load live status.' });
  }
});

// GET /api/parent/child/:studentId/history?days=7 — past arrivals at their stop
// Reads from arrivalLogs collection: { stopId, arrivedAt, tripId }
// Cross-references trips collection for tripType (morning/afternoon).
// NOTE: requires Firestore composite index on arrivalLogs: (stopId ==, arrivedAt desc)
router.get('/child/:studentId/history', async (req, res) => {
  const { studentId } = req.params;
  const days = Math.min(parseInt(req.query.days, 10) || 7, 30);

  try {
    const result = await getOwnedStudent(studentId, req.user.phone);
    if (result.error) return res.status(result.error).json({ error: result.message });
    const { student } = result;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const logsSnap = await db
      .collection('arrivalLogs')
      .where('stopId', '==', student.stopId)
      .where('arrivedAt', '>=', cutoff)
      .orderBy('arrivedAt', 'desc')
      .get();

    // Cross-reference trip type (morning/afternoon) for each log entry.
    const tripIds = [...new Set(logsSnap.docs.map((d) => d.data().tripId))];
    const tripDocs = await Promise.all(tripIds.map((id) => db.collection('trips').doc(id).get()));
    const tripById = Object.fromEntries(
      tripDocs.filter((d) => d.exists).map((d) => [d.id, d.data()])
    );

    const history = logsSnap.docs.map((d) => {
      const log = d.data();
      const trip = tripById[log.tripId];
      return {
        id: d.id,
        arrivedAt: log.arrivedAt,
        tripType: trip?.type || 'unknown',
        date: trip?.date || null,
      };
    });

    return res.json({ history });
  } catch (err) {
    console.error('parent/child/history failed:', err.message);
    return res.status(500).json({ error: 'Failed to load trip history.' });
  }
});

// GET /api/parent/alerts — notification feed across ALL of this parent's children
// Reads from alerts collection: { parentPhone, type, title, message, createdAt }
// NOTE: requires Firestore composite index on alerts: (parentPhone ==, createdAt desc)
router.get('/alerts', async (req, res) => {
  try {
    const snap = await db
      .collection('alerts')
      .where('parentPhone', '==', req.user.phone)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    const alerts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return res.json({ alerts });
  } catch (err) {
    console.error('parent/alerts failed:', err.message);
    return res.status(500).json({ error: 'Failed to load alerts.' });
  }
});

module.exports = router;
