import { io } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

let socket = null;

export async function connectSocket() {
  if (socket?.connected) return socket;

  const token = await SecureStore.getItemAsync('accessToken');

  socket = io(BASE_URL, {
    auth: { token },
    transports: ['websocket'],
  });

  return new Promise((resolve, reject) => {
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => reject(err));
  });
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

// ── Driver helpers ──────────────────────────────────────────────────────────

// Call once after driver:join so the server maps this socket to a bus room.
export function joinBusRoom(busId) {
  socket?.emit('driver:join', { busId });
}

// Send a GPS tick from the driver's device.
export function sendLocationUpdate({ lat, lng, speed, heading }) {
  socket?.emit('location:update', { lat, lng, speed, heading });
}

// ── Parent helpers ──────────────────────────────────────────────────────────

// Subscribe to live location + stop/SOS events for one bus.
// Server adds this socket to the bus:${busId} room so location:live pings arrive.
export function watchBus(busId) {
  socket?.emit('parent:watch', { busId });
}
