const admin = require('firebase-admin');

// Render (and most hosts) don't let you easily upload a JSON file as a secret.
// So the service account JSON is stored as a base64 string in an env var,
// decoded here at boot time.
if (!process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
  throw new Error(
    'FIREBASE_SERVICE_ACCOUNT_BASE64 is not set. Backend cannot start without Firebase credentials.'
  );
}

let serviceAccount;
try {
  const decoded = Buffer.from(
    process.env.FIREBASE_SERVICE_ACCOUNT_BASE64,
    'base64'
  ).toString('utf-8');
  serviceAccount = JSON.parse(decoded);
} catch (err) {
  throw new Error(
    'Failed to decode FIREBASE_SERVICE_ACCOUNT_BASE64. Make sure it is a valid base64-encoded service account JSON. Error: ' +
      err.message
  );
}

console.log('firebase: project_id =', serviceAccount.project_id);

const storageBucket =
  process.env.FIREBASE_STORAGE_BUCKET || `${serviceAccount.project_id}.appspot.com`;

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.project_id,
  storageBucket,
});

const db = admin.firestore();
db.settings({ preferRest: true });
const bucket = admin.storage().bucket();
console.log('firebase: FOUND');

module.exports = { admin, db, bucket };
