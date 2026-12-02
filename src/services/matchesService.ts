import type { Match, MatchFilters, MatchPage } from '../types/domain'

const pendingRequests = new Map<string, Promise<MatchPage>>()

export async function getMatches(filters: MatchFilters, signal?: AbortSignal): Promise<MatchPage> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== undefined && value !== null) params.set(key, String(value))
  }
  const url = `/api/matches?${params.toString()}`
  const cached = pendingRequests.get(url)
  if (cached) return cached

  const request = fetch(url, { signal, headers: { Accept: 'application/json' } }).then(async (response) => {
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.error || `Match request failed (${response.status})`)
    return payload as MatchPage
  }).finally(() => pendingRequests.delete(url))
  pendingRequests.set(url, request)
  return request
}

export async function getMatch(matchId: string, signal?: AbortSignal): Promise<Match> {
  const response = await fetch(`/api/matches/${encodeURIComponent(matchId)}`, { signal, headers: { Accept: 'application/json' } })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error || `Match request failed (${response.status})`)
  return payload.match as Match
}
