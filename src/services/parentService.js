import api from './api';

// All children linked to the logged-in parent's phone number.
export const getChildren = () =>
  api.get('/api/parent/children').then((r) => r.data.students);

// Live status for one child: { student, bus, stop, activeTrip, distanceToStopKm }
export const getChildToday = (studentId) =>
  api.get(`/api/parent/child/${studentId}/today`).then((r) => r.data);

// Arrival history for a child over the last N days. Returns array.
export const getChildHistory = (studentId, days = 7) =>
  api.get(`/api/parent/child/${studentId}/history`, { params: { days } }).then((r) => r.data.history);

// Notification feed across all of this parent's children. Returns array.
export const getAlerts = () =>
  api.get('/api/parent/alerts').then((r) => r.data.alerts);
