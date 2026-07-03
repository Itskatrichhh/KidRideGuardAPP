import api from './api';

// Dashboard
export const getDashboard = () =>
  api.get('/api/admin/dashboard').then((r) => r.data);

// Fleet — buses
export const getBuses = () =>
  api.get('/api/admin/buses').then((r) => r.data);
export const addBus = (payload) =>
  api.post('/api/admin/buses', payload).then((r) => r.data);
export const updateBus = (busId, payload) =>
  api.put(`/api/admin/buses/${busId}`, payload).then((r) => r.data);
export const deleteBus = (busId) =>
  api.delete(`/api/admin/buses/${busId}`).then((r) => r.data);

// Stops
export const getStops = (busId) =>
  api.get(`/api/admin/buses/${busId}/stops`).then((r) => r.data);
export const addStop = (busId, payload) =>
  api.post(`/api/admin/buses/${busId}/stops`, payload).then((r) => r.data);
export const deleteStop = (busId, stopId) =>
  api.delete(`/api/admin/buses/${busId}/stops/${stopId}`).then((r) => r.data);

// Drivers
export const getDrivers = () =>
  api.get('/api/admin/drivers').then((r) => r.data);
export const addDriver = (payload) =>
  api.post('/api/admin/drivers', payload).then((r) => r.data);
export const deleteDriver = (phone) =>
  api.delete(`/api/admin/drivers/${phone}`).then((r) => r.data);

// Students
export const getStudents = () =>
  api.get('/api/admin/students').then((r) => r.data);
export const addStudent = (payload) =>
  api.post('/api/admin/students', payload).then((r) => r.data);
export const updateStudent = (studentId, payload) =>
  api.put(`/api/admin/students/${studentId}`, payload).then((r) => r.data);
export const deleteStudent = (studentId) =>
  api.delete(`/api/admin/students/${studentId}`).then((r) => r.data);

// SOS alerts
export const getSosAlerts = (status) =>
  api.get('/api/admin/sos', { params: status ? { status } : {} }).then((r) => r.data);
export const acknowledgeSos = (alertId, notes) =>
  api.post(`/api/admin/sos/${alertId}/acknowledge`, { notes }).then((r) => r.data);
export const resolveSos = (alertId, notes) =>
  api.post(`/api/admin/sos/${alertId}/resolve`, { notes }).then((r) => r.data);
