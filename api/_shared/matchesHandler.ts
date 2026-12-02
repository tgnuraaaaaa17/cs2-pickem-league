import type { Match, TeamRef } from '../../src/types/domain'

type PandaTeam = { id?: number; name?: string; slug?: string; acronym?: string | null; image_url?: string | null }
export type PandaMatch = {
  id: number; slug?: string; name?: string | null; status?: string; begin_at?: string | null; end_at?: string | null
  number_of_games?: number; tournament?: { id?: number; name?: string; slug?: string; region?: string | null; league?: { name?: string }; serie?: { full_name?: string; name?: string } }
  league?: { name?: string }; serie?: { full_name?: string; name?: string }
  opponents?: Array<{ opponent?: PandaTeam; type?: string }>; results?: Array<{ team_id: number; score: number }>
  games?: Array<{ id: number; position?: number; map?: string | null; winner?: { name?: string } | null }>
  streams_list?: Array<{ language?: string; raw_url?: string }>
}

const teamRef = (team?: PandaTeam): TeamRef => ({
  id: team?.id ?? null, name: team?.name || 'TBD', slug: team?.slug || '', acronym: team?.acronym || null, imageUrl: team?.image_url || null,
})

export function normalizeMatch(raw: PandaMatch): Match {
  const opponents = raw.opponents || []
  const scores = new Map((raw.results || []).map((result) => [result.team_id, result.score]))
  const a = teamRef(opponents[0]?.opponent)
  const b = teamRef(opponents[1]?.opponent)
  const status = raw.status === 'running' ? 'live' : raw.status === 'finished' ? 'finished' : 'upcoming'
  const games = (raw.games || []).map((game) => ({ id: game.id, map: game.map || null, winner: game.winner?.name || null }))
  const stream = raw.streams_list?.find((item) => item.raw_url)
  return {
    id: String(raw.id), slug: raw.slug || String(raw.id), name: raw.name || `${a.name} vs ${b.name}`,
    tournament: raw.tournament?.name || 'CS2 Tournament', tournamentId: raw.tournament?.id || null,
    league: raw.tournament?.league?.name || raw.league?.name || 'CS2 Esports',
    serie: raw.tournament?.serie?.full_name || raw.tournament?.serie?.name || raw.serie?.full_name || raw.serie?.name || '',
    region: raw.tournament?.region || 'International', stage: raw.tournament?.name || 'Tournament match',
    beginAt: raw.begin_at || null, endAt: raw.end_at || null, status,
    bestOf: raw.number_of_games || 3, teamA: a, teamB: b,
    scoreA: a.id ? scores.get(a.id) ?? null : null, scoreB: b.id ? scores.get(b.id) ?? null : null,
    games, streams: stream?.raw_url ? [{ language: stream.language || 'en', rawUrl: stream.raw_url }] : [],
    communityPick: null,
  }
}

export async function fetchPandaMatchById(id: string, token: string) {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' }
  let response = await fetch(`https://api.pandascore.co/csgo/matches/${encodeURIComponent(id)}`, { headers })
  if (response.status === 403) {
    const params = new URLSearchParams({ 'filter[id]': id, per_page: '1', page: '1' })
    response = await fetch(`https://api.pandascore.co/csgo/matches?${params}`, { headers })
  }
  if (!response.ok) return { response, match: null }
  const payload = await response.json() as PandaMatch | PandaMatch[]
  const match = Array.isArray(payload) ? payload.find(item => String(item.id) === id) || null : payload
  return { response, match }
}

function matchesFilter(match: Match, query: URLSearchParams) {
  const q = (query.get('search') || '').trim().toLowerCase()
  const team = (query.get('team') || '').trim().toLowerCase()
  const tournament = (query.get('tournament') || '').trim().toLowerCase()
  const region = (query.get('region') || '').trim().toLowerCase()
  const bestOf = query.get('bestOf')
  const from = query.get('from') ? Date.parse(`${query.get('from')}T00:00:00`) : NaN
  const to = query.get('to') ? Date.parse(`${query.get('to')}T23:59:59`) : NaN
  const time = match.beginAt ? Date.parse(match.beginAt) : 0
  if (q && !`${match.name} ${match.tournament} ${match.teamA.name} ${match.teamB.name}`.toLowerCase().includes(q)) return false
  if (team && !`${match.teamA.name} ${match.teamB.name}`.toLowerCase().includes(team)) return false
  const eventFields = `${match.tournament} ${match.league} ${match.serie}`.toLowerCase()
  if (tournament && !eventFields.includes(tournament)) return false
  if (region && !match.region.toLowerCase().includes(region)) return false
  if (bestOf && String(match.bestOf) !== bestOf) return false
  if (!Number.isNaN(from) && time < from) return false
  if (!Number.isNaN(to) && time > to) return false
  return true
}

function applyStatus(matches: Match[], status: string) {
  if (status === 'all') return matches
  if (status === 'live') return matches.filter((match) => match.status === 'live')
  if (status === 'finished') return matches.filter((match) => match.status === 'finished')
  return matches.filter((match) => match.status === 'upcoming' && (!match.beginAt || Date.parse(match.beginAt) > Date.now()))
}

export async function handleMatchRequest(req: any, res: any, token: string | undefined) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' })
  if (!token) return res.status(503).json({ error: 'Live CS2 data is not connected. Add PANDASCORE_TOKEN to the server environment.' })

  const url = new URL(req.url || '/api/matches', 'http://localhost')
  const pathname = url.pathname.replace(/\/+$/, '')
  const id = pathname.match(/^\/api\/matches\/([^/]+)$/)?.[1] || url.searchParams.get('matchId') || undefined
  const upstreamPath = (() => {
    const status = url.searchParams.get('status') || 'upcoming'
    if (status === 'live') return '/csgo/matches/running'
    if (status === 'finished') return '/csgo/matches/past'
    if (status === 'all') return '/csgo/matches'
    return '/csgo/matches/upcoming'
  })()
  const upstreamParams = new URLSearchParams()
  upstreamParams.set('per_page', '100')
  upstreamParams.set('page', '1')
  upstreamParams.set('sort', url.searchParams.get('sort') === 'tournament' ? 'tournament_id' : 'begin_at')

  try {
    if (id) {
      const result = await fetchPandaMatchById(id, token)
      if (!result.response.ok) {
        const note = result.response.status === 401 || result.response.status === 403 ? 'PandaScore rejected this match detail request for the current plan.' : `PandaScore returned ${result.response.status}.`
        return res.status(result.response.status).json({ error: note })
      }
      if (!result.match) return res.status(404).json({ error: 'Match not found.' })
      return res.status(200).json({ match: normalizeMatch(result.match) })
    }

    const response = await fetch(`https://api.pandascore.co${upstreamPath}?${upstreamParams}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (!response.ok) {
      const note = response.status === 401 || response.status === 403 ? 'PandaScore rejected the token or plan access.' : `PandaScore returned ${response.status}.`
      return res.status(response.status).json({ error: note })
    }
    const payload = await response.json() as PandaMatch[] | PandaMatch

    const rawMatches = Array.isArray(payload) ? payload : []
    const sourceTotal = Number(response.headers.get('X-Total')) || rawMatches.length
    const pagesToLoad = Math.min(5, Math.ceil(sourceTotal / 100))
    const laterPages = await Promise.all(Array.from({ length: Math.max(0, pagesToLoad - 1) }, async (_, index) => {
      const pageParams = new URLSearchParams(upstreamParams)
      pageParams.set('page', String(index + 2))
      const pageResponse = await fetch(`https://api.pandascore.co${upstreamPath}?${pageParams}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
      if (!pageResponse.ok) return [] as PandaMatch[]
      const pagePayload = await pageResponse.json() as PandaMatch[]
      return Array.isArray(pagePayload) ? pagePayload : []
    }))
    const all = applyStatus([...rawMatches, ...laterPages.flat()].map(normalizeMatch), url.searchParams.get('status') || 'upcoming')
      .filter((match) => matchesFilter(match, url.searchParams))
    const sort = url.searchParams.get('sort') || '-begin_at'
    all.sort((a, b) => sort === 'tournament'
      ? a.tournament.localeCompare(b.tournament) || (a.beginAt || '').localeCompare(b.beginAt || '')
      : (a.beginAt || '').localeCompare(b.beginAt || '') * (sort.startsWith('-') ? -1 : 1))
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const pageSize = [10, 20, 50].includes(Number(url.searchParams.get('pageSize'))) ? Number(url.searchParams.get('pageSize')) : 10
    const start = (page - 1) * pageSize
    return res.status(200).json({ matches: all.slice(start, start + pageSize), total: all.length, page, pageSize, sourceTotal, fetched: rawMatches.length + laterPages.flat().length })
  } catch {
    return res.status(502).json({ error: 'Could not reach PandaScore. Check your connection and try again.' })
  }
}
