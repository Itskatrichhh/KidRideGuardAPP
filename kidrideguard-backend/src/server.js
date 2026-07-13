require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');
const multer = require('multer');

const authRoutes = require('./routes/auth.routes');
const driverRoutes = require('./routes/driver.routes');
const adminRoutes = require('./routes/admin.routes');
const superadminRoutes = require('./routes/superadmin.routes');
const parentRoutes = require('./routes/parent.routes');
const userRoutes = require('./routes/user.routes');
const { setupLocationSocket } = require('./sockets/locationSocket');

const app = express();
const server = http.createServer(app);

const allowedOrigins =
  process.env.ALLOWED_ORIGINS === '*'
    ? '*'
    : (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Health check — also doubles as the endpoint your keep-alive pinger
// (UptimeRobot etc.) should hit every 5-10 min to stop Render's free tier sleeping.
app.get('/health', (req, res) => res.json({ status: 'ok', time: Date.now() }));

app.use('/api/auth', authRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/parent', parentRoutes);
app.use('/api/user', userRoutes);

const io = new Server(server, {
  cors: { origin: allowedOrigins },
});
app.set('io', io); // so route handlers (e.g. SOS) can emit socket events
setupLocationSocket(io);

// Catch-all error handler — keeps stack traces out of API responses.
// Multer errors (oversized file, disallowed type) are client input mistakes,
// so surface their message with a 400 instead of a generic 500.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message === 'Only PDF, JPG, and PNG files are allowed.') {
    return res.status(400).json({ error: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Something went wrong on our end.' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`KidRideGuard backend running on port ${PORT}`);
});
