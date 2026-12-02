export type MatchStatus = 'upcoming' | 'live' | 'finished'

export type TeamRef = {
  id: number | null
  name: string
  slug: string
  acronym: string | null
  imageUrl: string | null
}

export type Match = {
  id: string
  slug: string
  name: string
  tournament: string
  tournamentId: number | null
  league: string
  serie: string
  region: string
  stage: string
  beginAt: string | null
  endAt: string | null
  status: MatchStatus
  bestOf: number
  teamA: TeamRef
  teamB: TeamRef
  scoreA: number | null
  scoreB: number | null
  games: Array<{ id: number; map: string | null; winner: string | null }>
  streams: Array<{ language: string; rawUrl: string }>
  communityPick: { teamA: number; teamB: number } | null
}

export function eventLabel(match: Pick<Match, 'league' | 'serie' | 'tournament'>) {
  const parts = [match.league, match.serie].filter(Boolean)
  return parts.length ? parts.join(' · ') : match.tournament
}

export type MatchFilters = {
  search: string
  status: string
  tournament: string
  team: string
  bestOf: string
  from: string
  to: string
  region: string
  sort: string
  page: number
  pageSize: number
}

export type MatchPage = { matches: Match[]; total: number; page: number; pageSize: number }

export type Prediction = {
  id: string
  matchId: string
  matchName: string
  tournament: string
  teamA: TeamRef
  teamB: TeamRef
  predictedWinnerId: number
  predictedScoreA: number
  predictedScoreB: number
  bestOf: number
  status: 'pending' | 'correct' | 'incorrect' | 'cancelled'
  pointsAwarded: number
  createdAt: string
  updatedAt: string
  beginAt: string | null
}

export type LeaderboardEntry = {
  uid: string
  displayName: string
  points: number
  predictions: number
  correct: number
  bestStreak: number
  updatedAt: string
}

export const defaultMatchFilters: MatchFilters = {
  search: '', status: 'upcoming', tournament: '', team: '', bestOf: '',
  from: '', to: '', region: '', sort: 'begin_at', page: 1, pageSize: 10,
}
