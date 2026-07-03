# KidRideGuard Backend — Driver Set (v1)

Node.js + Express + Socket.io + Firebase Admin (Firestore). Handles phone+OTP
auth (multi-role capable) and the Driver app's endpoints: today's route,
roster, mark-arrived, SOS, and live GPS relay.

## 1. Firestore setup

Create these collections manually (or seed via script — none provided yet,
do this by hand for your first test driver):

### `users/{phone}`
```json
{
  "name": "Ravi Kumar",
  "roles": ["driver"]
}
```
Doc ID = the 10-digit phone number, no country code, no spaces.
This is how you "pre-register" a driver — add this doc BEFORE they try to log in.
No entry here = login is rejected, by design.

### `buses/{busId}`
```json
{
  "driverPhone": "9876543210",
  "plateNumber": "TS09EA1234",
  "routeName": "Miyapur Loop",
  "schoolId": "school_001",
  "lastLocation": { "lat": 17.4933, "lng": 78.3915, "speed": 0, "heading": 0 },
  "lastLocationAt": null
}
```

### `buses/{busId}/stops/{stopId}` (subcollection)
```json
{
  "name": "JNTU Metro Station",
  "order": 1,
  "lat": 17.4935,
  "lng": 78.3920,
  "status": "pending"
}
```
`status` is one of: `pending`, `arrived`.

### `students/{studentId}`
```json
{
  "name": "Jane Doe",
  "busId": "bus_doc_id_here",
  "stopId": "stop_doc_id_here",
  "parentPhone": "9123456789",
  "status": "waiting"
}
```

### `sosAlerts/{autoId}` — written by the backend, don't create manually.

### `otps/{phone}` — written by the backend, don't create manually.
These auto-delete themselves on successful verify or expiry check. Not a
real TTL policy yet — for production, add a Firestore TTL policy on this
collection so stale unclaimed OTPs get purged automatically instead of
sitting there forever.

## 2. Firestore security rules

Your Firestore rules matter as much as this backend — if they're left wide
open (test mode), anyone with your Firebase config can read/write your
entire database directly, bypassing this API completely. Minimum starting
point:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Nobody reads/writes directly from client SDKs.
    // All access goes through this backend using the Admin SDK,
    // which bypasses these rules entirely.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```
This locks Firestore down so only your backend (via Admin SDK, which ignores
these rules) can touch it. Your React Native app should NEVER talk to
Firestore directly for this reason — it always goes through this API.

## 3. Environment variables

Copy `.env.example` to `.env` and fill in:
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — generate with `openssl rand -hex 32`
- `FIREBASE_SERVICE_ACCOUNT_BASE64` — see instructions in `.env.example`
- `MSG91_AUTH_KEY` / `MSG91_TEMPLATE_ID` — from your MSG91 dashboard. You must
  create a DLT-approved SMS template before this works for real Indian numbers.
  Until then, leaving these blank makes the backend print the OTP to the
  server console instead of sending SMS — usable for local testing only.

## 4. Run locally

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev
```
Server starts on `http://localhost:5000`. Health check: `GET /health`.

## 5. Deploy to Render (free tier)

1. Push this `kidrideguard-backend` folder to its own GitHub repo.
2. Render dashboard → New → Web Service → connect the repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add all the `.env` variables in Render's Environment tab (not a `.env` file — Render doesn't read one).
5. Once deployed, set up a free UptimeRobot monitor hitting
   `https://your-app.onrender.com/health` every 5 minutes to reduce cold-start
   delays. This does NOT fully solve Render free tier's random-restart
   behavior — see prior discussion. Treat this as dev/demo infra, not
   production-grade until you can afford the paid tier.

## 6. API summary

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/otp/request` | none | Send OTP to phone |
| POST | `/api/auth/otp/verify` | none | Verify OTP, returns token (1 role) or tempToken (multi-role) |
| POST | `/api/auth/role/select` | tempToken | Pick role when phone has multiple |
| POST | `/api/auth/refresh` | refreshToken | Get new access token |
| GET | `/api/driver/today` | driver JWT | Bus, route, stops for today |
| GET | `/api/driver/roster` | driver JWT | Students on this driver's bus |
| POST | `/api/driver/stop/:stopId/arrived` | driver JWT | Mark a stop arrived |
| POST | `/api/driver/sos` | driver JWT | Trigger SOS alert |

Socket.io events: `driver:join`, `location:update` (driver emits),
`location:live` (server broadcasts to bus room), `sos:new` (server → admin room).
