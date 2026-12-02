import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query,
  serverTimestamp, setDoc, where,
} from 'firebase/firestore'
import { db } from './firebase'
import { auth } from './firebase'
import type { LeaderboardEntry, Match, Prediction } from '../types/domain'

function requireDb() {
  if (!db) throw new Error('Firebase is not configured.')
  return db
}

function serialize(value: Record<string, unknown>) {
  return JSON.parse(JSON.stringify(value, (_, item) => item?.toDate ? item.toDate().toISOString() : item)) as Record<string, unknown>
}

export async function savePrediction(uid: string, match: Match, scoreA: number, scoreB: number) {
  await predictionRequest(uid, 'POST', { matchId: match.id, scoreA, scoreB })
  return { id: match.id, matchId: match.id, matchName: match.name, tournament: match.tournament, teamA: match.teamA, teamB: match.teamB, bestOf: match.bestOf, predictedWinnerId: scoreA > scoreB ? match.teamA.id! : match.teamB.id!, predictedScoreA: scoreA, predictedScoreB: scoreB, status: 'pending', pointsAwarded: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), beginAt: match.beginAt } as Prediction
}

async function predictionRequest(uid: string, method: 'POST'|'PATCH'|'DELETE', body: Record<string, unknown>) {
  const currentUser = auth?.currentUser
  if (!currentUser || currentUser.uid !== uid) throw new Error('Sign in to continue.')
  const token = await currentUser.getIdToken()
  const response = await fetch('/api/predictions', { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || `Prediction request failed (${response.status}).`)
}

export async function listPredictions(uid: string): Promise<Prediction[]> {
  const database = requireDb()
  const snap = await getDocs(query(collection(database, 'users', uid, 'predictions'), orderBy('createdAt', 'desc')))
  return snap.docs.map((item) => ({ id: item.id, ...serialize(item.data()) } as Prediction))
}

export async function updatePrediction(uid: string, id: string, changes: Pick<Prediction, 'predictedWinnerId' | 'predictedScoreA' | 'predictedScoreB'>) {
  await predictionRequest(uid, 'PATCH', { matchId: id, predictedScoreA: changes.predictedScoreA, predictedScoreB: changes.predictedScoreB })
}

export async function deletePrediction(uid: string, id: string) {
  await predictionRequest(uid, 'DELETE', { matchId: id })
}

export async function getFavorites(uid: string): Promise<string[]> {
  const snap = await getDocs(collection(requireDb(), 'users', uid, 'favorites'))
  return snap.docs.map((item) => item.id)
}

export async function listFavoriteTeams(uid: string): Promise<Array<{ id: number; name: string; slug: string; imageUrl: string | null }>> {
  const snap = await getDocs(collection(requireDb(), 'users', uid, 'favorites'))
  return snap.docs.map(item => ({ id: Number(item.id), ...item.data() } as { id: number; name: string; slug: string; imageUrl: string | null }))
}

export async function toggleFavorite(uid: string, team: { id: number; name: string; slug: string; imageUrl: string | null }) {
  const ref = doc(requireDb(), 'users', uid, 'favorites', String(team.id))
  const existing = await getDoc(ref)
  if (existing.exists()) await deleteDoc(ref)
  else await setDoc(ref, { ...team, createdAt: serverTimestamp() })
}

export async function listLeaderboard(): Promise<LeaderboardEntry[]> {
  const snap = await getDocs(query(collection(requireDb(), 'leaderboard'), orderBy('points', 'desc'), limit(100)))
  return snap.docs.map((item) => ({ uid: item.id, ...serialize(item.data()) } as LeaderboardEntry))
}

export async function getProfile(uid: string) {
  const snap = await getDoc(doc(requireDb(), 'users', uid))
  if (snap.exists()) return serialize(snap.data())
  return null
}

export async function ensureProfile(uid: string, displayName: string, email: string) {
  const database = requireDb()
  const profile = doc(database, 'users', uid)
  const exists = await getDoc(profile)
  if (!exists.exists()) {
    await setDoc(profile, { uid, displayName, email, createdAt: new Date().toISOString() })
  }
  const ranking = doc(database, 'leaderboard', uid)
  const hasRanking = await getDoc(ranking)
  if (!hasRanking.exists()) {
    await setDoc(doc(database, 'leaderboard', uid), {
      displayName, points: 0, predictions: 0, correct: 0, bestStreak: 0, updatedAt: new Date().toISOString(),
    })
  }
}

export async function getPublicProfile(uid: string) {
  const ref = doc(requireDb(), 'leaderboard', uid)
  const snap = await getDoc(ref)
  return snap.exists() ? ({ uid, ...serialize(snap.data()) } as LeaderboardEntry) : null
}

export async function countUserPredictions(uid: string) {
  const snap = await getDocs(query(collection(requireDb(), 'users', uid, 'predictions'), where('status', 'in', ['correct', 'incorrect', 'pending'])))
  return snap.size
}
