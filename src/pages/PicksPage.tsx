import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePredictions } from '../hooks/usePredictions'
import { deletePrediction, updatePrediction } from '../services/firestoreService'
import { FeedbackBanner, LoadingState } from '../components/Feedback'
import type { Prediction } from '../types/domain'

function PicksPage() {
  const { user } = useAuth()
  const { predictions: items, loading, error, refresh } = usePredictions(user?.uid)
  const [params, setParams] = useSearchParams()
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const filteredItems = useMemo(() => items.filter(item =>
    (!params.get('status') || item.status === params.get('status')) &&
    (!params.get('tournament') || item.tournament === params.get('tournament'))
  ), [items, params])
  const tournaments = [...new Set(items.map(item => item.tournament))].sort()

  async function remove(id: string) {
    setActionError(''); setSuccess('')
    try { await deletePrediction(user!.uid, id); await refresh(); setSuccess('Prediction deleted.') }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Could not delete this pick.') }
  }
  async function edit(item: Prediction) {
    const raw = window.prompt(`Edit score for ${item.teamA.name} vs ${item.teamB.name} (format: 2-1)`, `${item.predictedScoreA}-${item.predictedScoreB}`)
    if (!raw) return
    const scores = raw.split(/[-:]/).map(Number)
    const target = Math.ceil((item.bestOf || 3) / 2)
    if (scores.length !== 2 || scores.some(n => !Number.isInteger(n) || n < 0 || n > target) || scores[0] === scores[1] || Math.max(...scores) !== target) {
      setActionError(`Enter a valid BO${item.bestOf || 3} score. One team must reach ${target} maps.`); return
    }
    setActionError(''); setSuccess('')
    try {
      await updatePrediction(user!.uid, item.id, { predictedWinnerId: scores[0] > scores[1] ? item.teamA.id! : item.teamB.id!, predictedScoreA: scores[0], predictedScoreB: scores[1] })
      await refresh(); setSuccess('Prediction updated.')
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Could not update this pick.') }
  }

  function filter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next)
  }

  return <section className="placeholder-page">
    <span className="eyebrow">YOUR ACCOUNT · SAVED PREDICTIONS</span><h1>My picks.</h1>
    <p>Review, edit, or remove predictions before each match starts. Picks lock at match time.</p>
    {(error || actionError) && <FeedbackBanner tone="error">{error || actionError}</FeedbackBanner>}
    {success && <FeedbackBanner tone="success">{success}</FeedbackBanner>}
    <div className="pick-filter-row"><label>Status<select value={params.get('status') || ''} onChange={e => filter('status', e.target.value)}><option value="">All statuses</option><option value="pending">Pending</option><option value="correct">Correct</option><option value="incorrect">Incorrect</option></select></label><label>Tournament<select value={params.get('tournament') || ''} onChange={e => filter('tournament', e.target.value)}><option value="">All tournaments</option>{tournaments.map(name => <option key={name}>{name}</option>)}</select></label></div>
    {loading ? <LoadingState label="Loading saved picks…" /> : !filteredItems.length ? <div className="detail-preview"><strong>{items.length ? 'No picks match these filters.' : 'No predictions yet.'}</strong><p>{items.length ? 'Clear one of the filters to see your other predictions.' : 'Find an upcoming CS2 match and submit your first pick.'}</p><Link className="button button-dark" to="/matches">Browse matches ↗</Link></div> : <div className="pick-list">{filteredItems.map(item => <article className="pick-row" key={item.id}><div><span className="eyebrow">{item.tournament} · {item.status.toUpperCase()}</span><h2>{item.matchName}</h2><p>{item.teamA.name} <b>{item.predictedScoreA} : {item.predictedScoreB}</b> {item.teamB.name}</p><small>{item.pointsAwarded} points</small></div><div className="pick-actions"><Link to={`/matches/${item.matchId}`}>Details ↗</Link>{item.status === 'pending' && <><button onClick={() => void edit(item)}>Edit</button><button onClick={() => void remove(item.id)}>Delete</button></>}</div></article>)}</div>}
  </section>
}
export default PicksPage
