import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

export function getAdmin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('Server data actions are not configured. Add FIREBASE_SERVICE_ACCOUNT_JSON to the server environment.')
  let app: App
  if (getApps().length) app = getApps()[0]
  else app = initializeApp({ credential: cert(JSON.parse(raw)) })
  return { auth: getAuth(app), db: getFirestore(app) }
}

export async function requireUser(req: any) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) throw new Error('Sign in to continue.')
  return getAdmin().auth.verifyIdToken(token)
}
