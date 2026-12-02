import type { Match, MatchFilters, MatchPage } from '../types/domain'

const pendingRequests = new Map<string, Promise<MatchPage>>()

export async function getMatches(filters: MatchFilters, signal?: AbortSignal): Promise<MatchPage> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== undefined && value !== null) params.set(key, String(value))
  }
  const url = `/api/matches?${params.toString()}`
  // Abortable page effects must own their requests. In React StrictMode, the
  // first effect is intentionally aborted and immediately remounted; sharing
  // that promise would hand the second effect an already-aborted request.
  const cached = signal ? undefined : pendingRequests.get(url)
  if (cached) return cached

  const request = fetch(url, { signal, headers: { Accept: 'application/json' } }).then(async (response) => {
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.error || `Match request failed (${response.status})`)
    return payload as MatchPage
  })
  if (signal) return request

  const sharedRequest = request.finally(() => pendingRequests.delete(url))
  pendingRequests.set(url, sharedRequest)
  return sharedRequest
}

export async function getMatch(matchId: string, signal?: AbortSignal): Promise<Match> {
  const response = await fetch(`/api/matches?matchId=${encodeURIComponent(matchId)}`, { signal, headers: { Accept: 'application/json' } })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error || `Match request failed (${response.status})`)
  return payload.match as Match
}
