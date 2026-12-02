import type { Match, MatchFilters, MatchPage } from '../types/domain'

const pendingRequests = new Map<string, Promise<MatchPage>>()

async function readApiResponse<T>(response: Response, label: string): Promise<T> {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    const hint = response.status === 404
      ? 'The API route was not found.'
      : 'The server returned a web page instead of JSON. Refresh the site to load the latest deployment.'
    throw new Error(`${label}: ${hint} (HTTP ${response.status})`)
  }
  const payload = await response.json() as T & { error?: string }
  if (!response.ok) throw new Error(payload.error || `${label} failed (HTTP ${response.status}).`)
  return payload
}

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

  const request = fetch(url, { signal, headers: { Accept: 'application/json' } })
    .then(response => readApiResponse<MatchPage>(response, 'Match request'))
  if (signal) return request

  const sharedRequest = request.finally(() => pendingRequests.delete(url))
  pendingRequests.set(url, sharedRequest)
  return sharedRequest
}

export async function getMatch(matchId: string, signal?: AbortSignal): Promise<Match> {
  const response = await fetch(`/api/matches?matchId=${encodeURIComponent(matchId)}`, { signal, headers: { Accept: 'application/json' } })
  const payload = await readApiResponse<{ match: Match }>(response, 'Match details request')
  return payload.match as Match
}
