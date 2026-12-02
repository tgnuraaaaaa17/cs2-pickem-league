import { FieldValue } from 'firebase-admin/firestore'
import { getAdmin, verifyFirebaseIdToken } from '../_shared/firebaseAdmin.js'
import { fetchPandaMatchById } from '../_shared/matchesHandler.js'

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' })
  const secret = process.env.CRON_SECRET
  let admin: ReturnType<typeof getAdmin>
  try { admin = getAdmin() } catch (error) { return res.status(503).json({ error: error instanceof Error ? error.message : 'Scoring is not configured.' }) }
  let uid: string | null = null
  if (req.method === 'GET') {
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Unauthorized.' })
  } else {
    const idToken = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
    try { uid = (await verifyFirebaseIdToken(idToken)).uid }
    catch { return res.status(401).json({ error: 'Sign in is required to recalculate your prediction results.' }) }
  }
  const token = process.env.PANDASCORE_TOKEN
  if (!token) return res.status(503).json({ error: 'PANDASCORE_TOKEN is not configured.' })

  try {
    const { db } = admin
    const source = uid ? db.collection('users').doc(uid).collection('predictions') : db.collectionGroup('predictions')
    const pending = await source.where('status', '==', 'pending').limit(uid ? 200 : 500).get()
    let settled = 0
    const duePredictions = pending.docs.filter(item => !item.data().beginAt || Date.parse(item.data().beginAt) <= Date.now()).slice(0, 50)
    for (const predictionDoc of duePredictions) {
      const prediction = predictionDoc.data()
      const { response, match } = await fetchPandaMatchById(String(prediction.matchId), token)
      if (!response.ok || !match || match.status !== 'finished') continue
      const score = new Map((match.results || []).map(item => [item.team_id, item.score]))
      const actualA = score.get(prediction.teamA.id)
      const actualB = score.get(prediction.teamB.id)
      if (actualA === undefined || actualB === undefined) continue
      const actualWinner = actualA > actualB ? prediction.teamA.id : prediction.teamB.id
      const correct = actualWinner === prediction.predictedWinnerId
      const exact = actualA === prediction.predictedScoreA && actualB === prediction.predictedScoreB
      const pointsAwarded = correct ? 3 + (exact ? 2 : 0) : 0
      const uid = prediction.uid
      const userRef = db.doc(`users/${uid}`)
      const leaderboardRef = db.doc(`leaderboard/${uid}`)
      await db.runTransaction(async tx => {
        const [current, user] = await Promise.all([tx.get(predictionDoc.ref), tx.get(userRef)])
        if (!current.exists || current.data()?.status !== 'pending') return
        tx.update(predictionDoc.ref, { status: correct ? 'correct' : 'incorrect', pointsAwarded, actualScoreA: actualA, actualScoreB: actualB, scoredAt: FieldValue.serverTimestamp() })
        tx.set(leaderboardRef, { displayName: user.data()?.displayName || 'Player', points: FieldValue.increment(pointsAwarded), predictions: FieldValue.increment(1), correct: FieldValue.increment(correct ? 1 : 0), updatedAt: FieldValue.serverTimestamp() }, { merge: true })
      })
      settled++
    }
    return res.status(200).json({ checked: duePredictions.length, settled })
  } catch (error) {
    return res.status(500).json({ error: error instanceof Error ? error.message : 'Scoring failed.' })
  }
}
