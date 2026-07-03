import api from './api';

// GET /api/driver/today — bus assignment, route name, stop list
export const getToday = () =>
  api.get('/api/driver/today').then((r) => r.data);

// GET /api/driver/roster — students on this driver's bus
export const getRoster = () =>
  api.get('/api/driver/roster').then((r) => r.data);

// POST /api/driver/stop/:stopId/arrived
export const markStopArrived = (stopId) =>
  api.post(`/api/driver/stop/${stopId}/arrived`).then((r) => r.data);

// POST /api/driver/sos { lat, lng }
export const sendSos = (lat, lng) =>
  api.post('/api/driver/sos', { lat, lng }).then((r) => r.data);
