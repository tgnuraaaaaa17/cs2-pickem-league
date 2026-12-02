import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePredictions } from '../hooks/usePredictions'

function DashboardPage() {
  const { user } = useAuth()
  const { predictions, error, loading, refresh } = usePredictions(user?.uid)
  const [scoreError, setScoreError] = useState('')
  const [scoreAttempt, setScoreAttempt] = useState(0)
  useEffect(() => {
    if (!user) return
    let cancelled = false
    void user.getIdToken()
      .then(token => fetch('/api/cron/score', { method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }))
      .then(async response => {
        const contentType = response.headers.get('content-type') || ''
        if (!contentType.includes('application/json')) {
          throw new Error('The scoring endpoint returned a web page instead of JSON. Check the latest deployment and server settings.')
        }
        const payload = await response.json() as { error?: string }
        if (!response.ok) throw new Error(payload.error || 'Could not refresh scoring.')
        if (!cancelled) { setScoreError(''); await refresh() }
      })
      .catch(e => { if (!cancelled) setScoreError(e instanceof Error ? e.message : 'Could not refresh match results.') })
    return () => { cancelled = true }
  }, [user, refresh, scoreAttempt])

  const stats = useMemo(() => {
    const byStatus = new Map<string, number>()
    const byTournament = new Map<string, number>()
    for (const pick of predictions) {
      byStatus.set(pick.status, (byStatus.get(pick.status) || 0) + 1)
      byTournament.set(pick.tournament, (byTournament.get(pick.tournament) || 0) + 1)
    }
    const completed = predictions.filter(p => p.status === 'correct' || p.status === 'incorrect')
    const correct = predictions.filter(p => p.status === 'correct').length
    return {
      completed, correct,
      points: predictions.reduce((sum, p) => sum + (p.pointsAwarded || 0), 0),
      byStatus: [...byStatus].sort((a, b) => b[1] - a[1]),
      byTournament: [...byTournament].sort((a, b) => b[1] - a[1]).slice(0, 5),
    }
  }, [predictions])

  return <section className="placeholder-page">
    <span className="eyebrow">MEMBER AREA · SEASON OVERVIEW</span><h1>Your dashboard.</h1>
    <p>Personal progress based on predictions saved to your account.</p>
    {error && <div className="auth-notice form-error" role="alert">{error}</div>}
    {scoreError && <div className="auth-notice" role="status">Could not refresh match results: {scoreError} <button className="logout-link" type="button" onClick={() => setScoreAttempt(value => value + 1)}>Try again</button></div>}
    {loading && <p>Loading your stats…</p>}
    <div className="dashboard-metrics">
      {[
        ['Predictions', predictions.length],
        ['Accuracy', stats.completed.length ? `${Math.round(stats.correct / stats.completed.length * 100)}%` : '—'],
        ['Points', stats.points],
        ['Correct picks', `${stats.correct}/${stats.completed.length}`],
      ].map(([label, value]) => <article key={String(label)}><small>{label}</small><strong>{value}</strong></article>)}
    </div>
    <div className="dashboard-columns">
      <article className="detail-preview"><strong>Results by status</strong>
        {stats.byStatus.length ? stats.byStatus.map(([status, count]) => <p key={status}><Link to={`/my-picks?status=${encodeURIComponent(status)}`}>{status}</Link><span className="metric-tail">{count}</span></p>) : <p>No predictions yet.</p>}
      </article>
      <article className="detail-preview"><strong>Predictions by tournament</strong>
        {stats.byTournament.length ? stats.byTournament.map(([name, count]) => <p key={name}><Link to={`/my-picks?tournament=${encodeURIComponent(name)}`}>{name}</Link><span className="metric-tail">{count}</span></p>) : <p>Submit picks to see your tournament breakdown.</p>}
      </article>
    </div>
    <div className="detail-preview"><strong>Recent picks</strong>{predictions.slice(0, 5).map(p => <p key={p.id}><Link to={`/matches/${p.matchId}`}>{p.matchName}</Link><span className="metric-tail">{p.status}</span></p>)}{!predictions.length && <p>Start by <Link to="/matches">finding a match ↗</Link>.</p>}</div>
  </section>
}
export default DashboardPage
