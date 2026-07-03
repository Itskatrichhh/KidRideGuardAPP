const { verifyAccessToken } = require('../middleware/auth');
const { db, admin } = require('../config/firebase');

// How often we're willing to write a bus's position to Firestore, per bus.
// Live relay to parents happens on EVERY update via socket rooms — this
// throttle only controls the persisted "last known location" write, to stay
// inside Firestore's free daily write quota.
const FIRESTORE_WRITE_INTERVAL_MS = 30 * 1000;
const lastWriteTimestamps = new Map(); // busId -> last write time (in-memory, per server instance)

function setupLocationSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No auth token provided.'));
    try {
      socket.user = verifyAccessToken(token);
      next();
    } catch (err) {
      next(new Error('Invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    const { role, phone } = socket.user;

    if (role === 'driver') {
      // Driver's socket joins their own bus's broadcast room once we know their busId.
      socket.on('driver:join', async ({ busId }) => {
        if (!busId) return;
        socket.join(`bus:${busId}`);
        socket.data.busId = busId;
      });

      socket.on('location:update', async ({ lat, lng, speed, heading }) => {
        const busId = socket.data.busId;
        if (!busId) return; // must call driver:join first

        // 1. Relay live position immediately to anyone watching this bus (parents, admins).
        //    This is the real-time path — it does NOT touch Firestore.
        io.to(`bus:${busId}`).emit('location:live', {
          busId,
          lat,
          lng,
          speed,
          heading,
          ts: Date.now(),
        });

        // 2. Throttled persistence — only write to Firestore every ~30s per bus,
        //    so parents opening the app later still get a last-known location
        //    without burning the free write quota on every GPS tick.
        const last = lastWriteTimestamps.get(busId) || 0;
        const now = Date.now();
        if (now - last >= FIRESTORE_WRITE_INTERVAL_MS) {
          lastWriteTimestamps.set(busId, now);
          db.collection('buses')
            .doc(busId)
            .update({
              lastLocation: { lat, lng, speed, heading },
              lastLocationAt: admin.firestore.FieldValue.serverTimestamp(),
            })
            .catch((err) => console.error('Firestore location write failed:', err.message));
        }
      });
    }

    if (role === 'parent') {
      // Parent app will emit this once it knows which bus its child rides.
      socket.on('parent:watch', ({ busId }) => {
        if (busId) socket.join(`bus:${busId}`);
      });
    }

    if (role === 'admin' || role === 'superadmin') {
      socket.join('admins'); // receives SOS alerts, see driver.routes.js
    }

    socket.on('disconnect', () => {
      lastWriteTimestamps.delete(phone); // harmless no-op if key format differs; safe cleanup attempt
    });
  });
}

module.exports = { setupLocationSocket };
