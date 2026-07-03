// Shared Firestore query helpers used by both admin.routes.js and superadmin.routes.js.
// schoolId param: required for Admin (always scoped), optional for SuperAdmin (null = all schools).
//
// NOTE: Several queries below combine a where() + orderBy() on different fields.
// Firestore requires composite indexes for these. If a query fails with a
// "requires an index" error, follow the URL in the error message to create it
// in the Firebase console — takes ~1 minute.

const { admin } = require('../config/firebase');

async function getBuses(db, schoolId) {
  let q = db.collection('buses');
  if (schoolId) q = q.where('schoolId', '==', schoolId);
  const snap = await q.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function getDrivers(db, schoolId) {
  // Composite index needed: roles (array-contains) + schoolId (==)
  let q = db.collection('users').where('roles', 'array-contains', 'driver');
  if (schoolId) q = q.where('schoolId', '==', schoolId);
  const snap = await q.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function getStudents(db, schoolId) {
  let q = db.collection('students');
  if (schoolId) q = q.where('schoolId', '==', schoolId);
  const snap = await q.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// statusFilter: 'active' | 'acknowledged' | 'resolved' | null (all)
// Composite index needed: schoolId (==) + createdAt (desc) if schoolId is used with orderBy.
async function getSosAlerts(db, schoolId, statusFilter = null) {
  let q = db.collection('sosAlerts').orderBy('createdAt', 'desc');
  if (schoolId) q = q.where('schoolId', '==', schoolId);
  if (statusFilter) q = q.where('status', '==', statusFilter);
  const snap = await q.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Returns aggregate counts + most recent active SOS alerts for a dashboard summary.
async function getDashboardStats(db, schoolId) {
  const buildQuery = (collection, field, value) => {
    let q = db.collection(collection);
    if (schoolId) q = q.where('schoolId', '==', schoolId);
    if (field) q = q.where(field, '==', value);
    return q.get();
  };

  const [busesSnap, studentsSnap, sosSnap] = await Promise.all([
    buildQuery('buses'),
    buildQuery('students'),
    buildQuery('sosAlerts', 'status', 'active'),
  ]);

  return {
    totalBuses: busesSnap.size,
    totalStudents: studentsSnap.size,
    activeSosCount: sosSnap.size,
    recentAlerts: sosSnap.docs.slice(0, 5).map((d) => ({ id: d.id, ...d.data() })),
  };
}

module.exports = { getBuses, getDrivers, getStudents, getSosAlerts, getDashboardStats };
