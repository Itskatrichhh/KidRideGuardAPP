import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

// Maps a role string to its Expo Router home route.
export function roleHomeRoute(role) {
  const routes = {
    admin: '/admin/dashboard',
    superadmin: '/superadmin/school',
    driver: '/driver/home',
    parent: '/parent/home',
  };
  return routes[role] || '/';
}

// POST /api/auth/otp/request
export async function requestOtp(phone) {
  const { data } = await axios.post(`${BASE_URL}/api/auth/otp/request`, { phone });
  return data;
}

// POST /api/auth/otp/verify
// Returns { singleRole: true, role } on direct login,
// or { singleRole: false, tempToken, roles } for the role picker.
export async function verifyOtp(phone, otp) {
  const { data } = await axios.post(`${BASE_URL}/api/auth/otp/verify`, { phone, otp });

  if (data.accessToken) {
    await SecureStore.setItemAsync('accessToken', data.accessToken);
    await SecureStore.setItemAsync('refreshToken', data.refreshToken);
    await SecureStore.setItemAsync('userRole', data.role);
    return { singleRole: true, role: data.role };
  }

  return { singleRole: false, tempToken: data.tempToken, roles: data.roles };
}

// POST /api/auth/role/select — called after the role picker screen.
// Returns the confirmed role string.
export async function selectRole(tempToken, role) {
  const { data } = await axios.post(`${BASE_URL}/api/auth/role/select`, { tempToken, role });
  await SecureStore.setItemAsync('accessToken', data.accessToken);
  await SecureStore.setItemAsync('refreshToken', data.refreshToken);
  await SecureStore.setItemAsync('userRole', data.role);
  return data.role;
}

// Called on app launch: returns the stored role if a session exists, else null.
// Does NOT validate the token against the server — the first protected API call
// will 401 and trigger a refresh if the token has actually expired.
export async function getExistingSession() {
  try {
    const [token, role] = await Promise.all([
      SecureStore.getItemAsync('accessToken'),
      SecureStore.getItemAsync('userRole'),
    ]);
    return token && role ? role : null;
  } catch {
    return null;
  }
}

// Clears all stored credentials. Call on manual logout.
export async function logout() {
  await Promise.all([
    SecureStore.deleteItemAsync('accessToken'),
    SecureStore.deleteItemAsync('refreshToken'),
    SecureStore.deleteItemAsync('userRole'),
  ]);
}
