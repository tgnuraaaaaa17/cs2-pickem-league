import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { auth, firebaseConfigured } from './firebase'
import { ensureProfile } from './firestoreService'

function requireAuth() {
  if (!auth || !firebaseConfigured) {
    throw new Error('Firebase is not set up yet. Add the Firebase web app values to .env.local, then restart the app.')
  }
  return auth
}

export async function registerWithEmail(name: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(requireAuth(), email, password)
  await updateProfile(credential.user, { displayName: name })
  try { await ensureProfile(credential.user.uid, name, email) } catch { /* Auth remains usable; Firestore setup can be completed later. */ }
  return credential.user
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(requireAuth(), email, password)
  return credential.user
}

export async function logout() {
  await signOut(requireAuth())
}

export function observeAuth(callback: (user: User | null) => void) {
  if (!auth) {
    callback(null)
    return () => undefined
  }
  return onAuthStateChanged(auth, callback)
}

export function firebaseSetupMessage() {
  return firebaseConfigured ? '' : 'Firebase is not connected yet. Add your Firebase web app settings to .env.local and restart the app.'
}
