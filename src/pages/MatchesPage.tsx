import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getMatches } from '../services/matchesService'
import { MatchCard } from '../components/MatchCard'
import { defaultMatchFilters, type MatchFilters, type MatchPage } from '../types/domain'
import { useDebounce } from '../hooks/useDebounce'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { FeedbackBanner, LoadingState } from '../components/Feedback'

const paramsToFilters = (params: URLSearchParams): MatchFilters => ({
  ...defaultMatchFilters, search: params.get('search') || '', status: params.get('status') || 'upcoming',
  tournament: params.get('tournament') || '', team: params.get('team') || '', bestOf: params.get('bestOf') || '',
  from: params.get('from') || '', to: params.get('to') || '', region: params.get('region') || '',
  sort: params.get('sort') || 'begin_at', page: Math.max(1, Number(params.get('page')) || 1),
  pageSize: [10, 20, 50].includes(Number(params.get('pageSize'))) ? Number(params.get('pageSize')) : 10,
})
function MatchesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => paramsToFilters(searchParams), [searchParams])
  const [searchText, setSearchText] = useState(filters.search)
  const debouncedSearch = useDebounce(searchText, 350)
  const [result, setResult] = useState<MatchPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const online = useOnlineStatus()
  const requestVersion = useRef(0)

  useEffect(() => setSearchText(filters.search), [filters.search])
  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      const next = new URLSearchParams(searchParams); debouncedSearch ? next.set('search', debouncedSearch) : next.delete('search'); next.delete('page'); setSearchParams(next, { replace: true })
    }
  }, [debouncedSearch, filters.search, searchParams, setSearchParams])
  useEffect(() => {
    const request = ++requestVersion.current
    setLoading(true); setError('')
    getMatches(filters).then(next => { if (request === requestVersion.current) setResult(next) })
      .catch((e: unknown) => { if (request === requestVersion.current) setError(e instanceof Error ? e.message : 'Could not load matches.') })
      .finally(() => { if (request === requestVersion.current) setLoading(false) })
    return () => { if (request === requestVersion.current) requestVersion.current++ }
  }, [filters])

  function change(key: keyof MatchFilters, value: string) { const next = new URLSearchParams(searchParams); value ? next.set(key, value) : next.delete(key); next.delete('page'); setSearchParams(next) }
  return <section className="placeholder-page matches-preview"><span className="eyebrow">PANDASCORE · CS2 MATCH CENTER</span><h1>Every match<br />has a story.</h1><p>Browse professional Counter-Strike matches, then save your predictions before play begins.</p>
    {!online && <div className="auth-notice" role="status">You are offline. Match data needs a connection; cached app pages remain available.</div>}
    <div className="match-filters" aria-label="Match filters">
      <label>Search teams or event<input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="NAVI, ESL…" /></label>
      <label>Status<select value={filters.status} onChange={e => change('status', e.target.value)}><option value="upcoming">Upcoming</option><option value="live">Live</option><option value="finished">Finished</option><option value="all">All</option></select></label>
      <label>Tournament<input value={filters.tournament} onChange={e => change('tournament', e.target.value)} placeholder="Tournament" /></label>
      <label>Team<input value={filters.team} onChange={e => change('team', e.target.value)} placeholder="Team name" /></label>
      <label>Best of<select value={filters.bestOf} onChange={e => change('bestOf', e.target.value)}><option value="">Any</option><option value="1">BO1</option><option value="3">BO3</option><option value="5">BO5</option></select></label>
      <label>Region<input value={filters.region} onChange={e => change('region', e.target.value)} placeholder="Region" /></label>
      <label>From<input type="date" value={filters.from} onChange={e => change('from', e.target.value)} /></label>
      <label>To<input type="date" value={filters.to} onChange={e => change('to', e.target.value)} /></label>
      <label>Sort<select value={filters.sort} onChange={e => change('sort', e.target.value)}><option value="begin_at">Soonest</option><option value="-begin_at">Latest</option><option value="tournament">Tournament A–Z</option></select></label>
      <label>Per page<select value={filters.pageSize} onChange={e => change('pageSize', e.target.value)}><option>10</option><option>20</option><option>50</option></select></label>
    </div>
    <p className="result-count" aria-live="polite">{loading ? 'Loading matches…' : `${result?.total ?? 0} matches found`}</p>
    {error && <FeedbackBanner tone="error">{error}{error.includes('PANDASCORE_TOKEN') && <p>Get a token from <a href="https://app.pandascore.co/" target="_blank" rel="noreferrer">PandaScore dashboard ↗</a>, then add it to <code>.env.local</code> as <code>PANDASCORE_TOKEN=…</code> and restart the dev server.</p>}{!online&&<p>Open the <Link to="/offline">offline page ↗</Link> or reconnect and refresh.</p>}</FeedbackBanner>}
    {loading && <LoadingState label="Loading matches…" />}
    {!loading && !error && !result?.matches.length && <div className="detail-preview"><strong>No matches match these filters.</strong><p>Try clearing a filter or select “All” status.</p></div>}
    {!loading && !error && !!result?.matches.length && <div className="match-grid">{result.matches.map(match => <Link className="match-card-link" to={`/matches/${match.id}`} key={match.id}><MatchCard match={match} /></Link>)}</div>}
    <div className="pagination"><button className="button button-dark" disabled={filters.page <= 1 || loading} onClick={() => change('page', String(filters.page - 1))}>← Previous</button><span>Page {filters.page} of {Math.max(1, Math.ceil((result?.total || 0) / filters.pageSize))}</span><button className="button button-dark" disabled={loading || filters.page >= Math.ceil((result?.total || 0) / filters.pageSize)} onClick={() => change('page', String(filters.page + 1))}>Next →</button></div>
  </section>
}
export default MatchesPage
