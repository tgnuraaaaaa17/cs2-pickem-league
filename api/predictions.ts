import { Timestamp } from 'firebase-admin/firestore'
import { getAdmin, requireUser } from './_shared/firebaseAdmin.js'
import { fetchPandaMatchById, normalizeMatch } from './_shared/matchesHandler.js'
import { eventLabel } from '../src/types/domain.js'

async function matchFromProvider(id: string) {
  const token = process.env.PANDASCORE_TOKEN
  if (!token) throw new Error('PANDASCORE_TOKEN is not configured on the server.')
  const { response, match } = await fetchPandaMatchById(id, token)
  if (!response.ok) throw new Error(response.status === 404 ? 'Match not found.' : `PandaScore returned ${response.status}.`)
  if (!match) throw new Error('Match not found.')
  return normalizeMatch(match)
}

function validateScore(match: ReturnType<typeof normalizeMatch>, scoreA: number, scoreB: number) {
  const target = Math.ceil(match.bestOf / 2)
  if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0 || scoreA > target || scoreB > target || scoreA === scoreB || Math.max(scoreA, scoreB) !== target) {
    throw new Error(`Enter a valid BO${match.bestOf} final score. One team must reach ${target} maps.`)
  }
  if (!match.teamA.id || !match.teamB.id) throw new Error('A pick requires both confirmed teams.')
  if (!match.beginAt || Date.parse(match.beginAt) <= Date.now() || match.status !== 'upcoming') throw new Error('Picks close when the match starts.')
}

export default async function handler(req: any, res: any) {
  if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed.' })
  try {
    const user = await requireUser(req)
    const { db } = getAdmin()
    const id = String(req.body?.matchId || req.body?.id || '')
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'A valid match ID is required.' })
    const ref = db.doc(`users/${user.uid}/predictions/${id}`)
    const current = await ref.get()
    if (req.method === 'DELETE') {
      if (!current.exists) return res.status(404).json({ error: 'Prediction not found.' })
      if (current.data()?.status !== 'pending') return res.status(409).json({ error: 'This prediction is already settled.' })
      const match = await matchFromProvider(id)
      if (!match.beginAt || Date.parse(match.beginAt) <= Date.now() || match.status !== 'upcoming') return res.status(409).json({ error: 'This prediction is locked because the match has started.' })
      await ref.delete()
      return res.status(200).json({ deleted: id })
    }

    const match = await matchFromProvider(id)
    const scoreA = Number(req.body?.predictedScoreA ?? req.body?.scoreA)
    const scoreB = Number(req.body?.predictedScoreB ?? req.body?.scoreB)
    validateScore(match, scoreA, scoreB)
    if (req.method === 'PATCH') {
      if (!current.exists) return res.status(404).json({ error: 'Prediction not found.' })
      if (current.data()?.status !== 'pending') return res.status(409).json({ error: 'This prediction is already settled.' })
    }
    if (current.exists && current.data()?.status !== 'pending') {
      return res.status(409).json({ error: 'This prediction is locked.' })
    }

    const target = scoreA > scoreB ? match.teamA.id! : match.teamB.id!
    const now = new Date().toISOString()
    await ref.set({
      uid: user.uid, matchId: id, matchName: match.name, tournament: eventLabel(match),
      teamA: match.teamA, teamB: match.teamB, bestOf: match.bestOf,
      predictedWinnerId: target, predictedScoreA: scoreA, predictedScoreB: scoreB,
      status: 'pending', pointsAwarded: 0, beginAt: match.beginAt,
      lockAt: Timestamp.fromDate(new Date(match.beginAt!)), updatedAt: now,
      ...(current.exists ? {} : { createdAt: now }),
    }, { merge: true })
    return res.status(current.exists ? 200 : 201).json({ id, saved: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Prediction request failed.'
    const status = message.includes('not configured') ? 503 : message.includes('Sign in') ? 401 : 400
    return res.status(status).json({ error: message })
  }
}
