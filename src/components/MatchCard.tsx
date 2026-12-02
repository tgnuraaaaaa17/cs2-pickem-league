import { eventLabel, type Match } from '../types/domain'

const dateLabel=(value:string|null)=>value?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'Time TBA'

export function MatchCard({match}:{match:Match}){
 const teams=[match.teamA,match.teamB]
 return <article className="match-card">
  <div className="match-card-top"><span className="event-mark">◈</span><span className="event-name">{eventLabel(match)}</span><span className="match-live-dot"/><span className="match-state">{match.status.toUpperCase()}</span></div>
  <div className="match-time"><span>{match.stage}</span><span>{dateLabel(match.beginAt)}</span></div>
  <div className="match-teams">{teams.map((team,index)=><div className="team-line" key={team.id||index}><span className="team-badge">{team.acronym||team.name.slice(0,3).toUpperCase()}</span><strong>{team.name}</strong><span className="team-rank">{index===0?match.scoreA??'':match.scoreB??''}</span></div>)}</div>
  <div className="match-card-bottom"><span>BEST OF {match.bestOf}</span><span className="pick-arrow">↗</span></div>
 </article>
}
