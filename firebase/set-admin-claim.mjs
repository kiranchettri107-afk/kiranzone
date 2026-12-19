/**
 * Optional server-side CLI script to grant Firebase Admin privileges
 * to a newly created Firebase Auth user (or create an admin user + set claim).
 *
 * Prerequisites:
 *   npm install firebase-admin
 *   Download your Service Account JSON from Firebase Console -> Project Settings -> Service Accounts
 *   Save it outside your webroot (never commit it!), then set GOOGLE_APPLICATION_CREDENTIALS.
 *
 * Usage:
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"
 *   node firebase/set-admin-claim.mjs <USER_UID>
 *   # OR create a new email/password admin directly:
 *   node firebase/set-admin-claim.mjs --create admin@yourdomain.com StrongPassword123 "Chief Editor"
 */

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

initializeApp({ credential: applicationDefault() });
const auth = getAuth();
const db = getFirestore();

const args = process.argv.slice(2);
if (!args.length) {
  console.error('Usage: node firebase/set-admin-claim.mjs <UID> OR --create <email> <password> [name]');
  process.exit(1);
}

let uid;
let email = '';
let name = 'Chief Editor';

if (args[0] === '--create') {
  [, email, , name = 'Chief Editor'] = args;
  const password = args[2];
  if (!email || !password || password.length < 6) {
    console.error('Provide valid email and password (min 6 characters).');
    process.exit(1);
  }
  const user = await auth.createUser({ email, password, displayName: name });
  uid = user.uid;
  console.log(`Created Firebase Auth user: ${email} (UID: ${uid})`);
} else {
  uid = args[0];
  const user = await auth.getUser(uid);
  email = user.email || '';
  name = user.displayName || 'Admin';
}

await auth.setCustomUserClaims(uid, { admin: true });
await db.collection('users').doc(uid).set({
  id: uid,
  name,
  email,
  role: 'admin',
  mode: 'firebase',
  updatedAt: new Date().toISOString()
}, { merge: true });

console.log(`Granted admin custom claim + Firestore users/${uid} role="admin" for ${email || uid}.`);
