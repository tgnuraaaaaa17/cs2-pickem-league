import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const firebaseKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))

function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('Server data actions are not configured. Add FIREBASE_SERVICE_ACCOUNT_JSON to the server environment.')
  return JSON.parse(raw) as ServiceAccount & { project_id?: string }
}

export function getAdmin() {
  const serviceAccount = getServiceAccount()
  let app: App
  if (getApps().length) app = getApps()[0]
  else app = initializeApp({ credential: cert(serviceAccount) })
  return { db: getFirestore(app) }
}

export async function requireUser(req: any) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) throw new Error('Sign in to continue.')
  return verifyFirebaseIdToken(token)
}

export async function verifyFirebaseIdToken(token: string) {
  const projectId = getServiceAccount().project_id
  if (!projectId) throw new Error('Firebase service account is missing project_id.')
  const { payload } = await jwtVerify(token, firebaseKeys, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  })
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Invalid Firebase user token.')
  return { uid: payload.sub }
}
