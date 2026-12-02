import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getMatch } from '../services/matchesService'
import { savePrediction } from '../services/firestoreService'
import type { Match } from '../types/domain'

function MatchDetailsPage() {
  const { matchId = '' } = useParams()
  const { user } = useAuth()
  const [match, setMatch] = useState<Match | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [scoreA, setScoreA] = useState(2)
  const [scoreB, setScoreB] = useState(0)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('')
    getMatch(matchId, controller.signal).then(setMatch).catch((e: unknown) => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load this match.') }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [matchId])
  useEffect(() => { if (match) { setScoreA(Math.ceil(match.bestOf / 2)); setScoreB(0) } }, [match])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!user || !match) return
    const target = Math.ceil(match.bestOf / 2)
    if (scoreA === scoreB || scoreA < 0 || scoreB < 0 || scoreA > target || scoreB > target || Math.max(scoreA, scoreB) !== target) { setMessage(`Enter a valid BO${match.bestOf} final score. One team must reach ${target} maps.`); return }
    setSaving(true); setMessage('')
    try { await savePrediction(user.uid, match, scoreA, scoreB); setMessage('Prediction saved. You can update it until the match starts.') }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not save prediction.') }
    finally { setSaving(false) }
  }
  if (loading) return <div className="page-loader" role="status">Loading match details…</div>
  if (!match) return <section className="placeholder-page"><Link className="back-link" to="/matches">← All matches</Link><span className="eyebrow">MATCH DETAILS</span><h1>Match unavailable.</h1><p>{error}</p><Link className="button button-dark" to="/matches">Browse matches <span>↗</span></Link></section>
  const fields = [['Status', match.status], ['Tournament', match.tournament], ['League', match.league], ['Series', match.serie || '—'], ['Stage', match.stage], ['Start time', match.beginAt ? new Date(match.beginAt).toLocaleString() : 'To be announced'], ['Best of', `BO${match.bestOf}`], ['Region', match.region], ['Score', match.scoreA === null ? 'Not started' : `${match.scoreA} : ${match.scoreB}`]]
  const locked = match.status !== 'upcoming' || !match.beginAt || Date.parse(match.beginAt) <= Date.now()
  return <section className="placeholder-page match-detail-page"><Link className="back-link" to="/matches">← All matches</Link><span className="eyebrow">{match.league} · {match.status.toUpperCase()}</span><h1>{match.teamA.name}<br /><span className="orange-dot">vs</span> {match.teamB.name}</h1><div className="detail-fields">{fields.map(([k,v]) => <div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    {!!match.streams.length && <div className="detail-preview"><strong>Watch live</strong>{match.streams.map(stream => <p key={stream.rawUrl}><a href={stream.rawUrl} target="_blank" rel="noreferrer">{stream.language} stream ↗</a></p>)}</div>}
    <div className="detail-preview prediction-box"><strong>Your prediction</strong><p>Pick the final map score. A correct winner earns 3 points; exact score earns 2 bonus points.</p>{user ? <form className="prediction-form" onSubmit={submit}><label>{match.teamA.name}<input type="number" min="0" max={Math.ceil(match.bestOf/2)} value={scoreA} onChange={e => setScoreA(Number(e.target.value))} /></label><span>:</span><label>{match.teamB.name}<input type="number" min="0" max={Math.ceil(match.bestOf/2)} value={scoreB} onChange={e => setScoreB(Number(e.target.value))} /></label><button className="button button-orange" disabled={saving || locked}>{saving ? 'Saving…' : !match.beginAt ? 'Picks unavailable · time TBA' : locked ? 'Picks are closed' : 'Save prediction ↗'}</button></form> : <Link className="button button-dark" to="/login">Log in to make a pick <span>↗</span></Link>}{message && <p className="form-message" aria-live="polite">{message}</p>}</div>
  </section>
}
export default MatchDetailsPage
