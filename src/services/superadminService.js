import api from './api';

// Schools
export const getSchools = () =>
  api.get('/api/superadmin/schools').then((r) => r.data);
export const addSchool = (payload) =>
  api.post('/api/superadmin/schools', payload).then((r) => r.data);
export const getSchoolDetail = (schoolId) =>
  api.get(`/api/superadmin/schools/${schoolId}`).then((r) => r.data);
export const updateSchool = (schoolId, payload) =>
  api.put(`/api/superadmin/schools/${schoolId}`, payload).then((r) => r.data);
export const setSchoolStatus = (schoolId, status) =>
  api.patch(`/api/superadmin/schools/${schoolId}/status`, { status }).then((r) => r.data);

// Admins
export const getAdmins = (schoolId) =>
  api.get('/api/superadmin/admins', { params: schoolId ? { schoolId } : {} }).then((r) => r.data);
export const addAdmin = (payload) =>
  api.post('/api/superadmin/admins', payload).then((r) => r.data);
export const deleteAdmin = (phone) =>
  api.delete(`/api/superadmin/admins/${phone}`).then((r) => r.data);

// Cross-school views
export const getAllBuses = (schoolId) =>
  api.get('/api/superadmin/buses', { params: schoolId ? { schoolId } : {} }).then((r) => r.data);
export const getAllSos = (schoolId) =>
  api.get('/api/superadmin/sos', { params: schoolId ? { schoolId } : {} }).then((r) => r.data);
export const getActivity = () =>
  api.get('/api/superadmin/activity').then((r) => r.data);
