import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMatches } from '../services/matchesService'
import { listLeaderboard } from '../services/firestoreService'
import type { Match, LeaderboardEntry } from '../types/domain'
import { SectionHeading } from '../components/SectionHeading'
import { MatchCard } from '../components/MatchCard'

const steps = [
  ['01', 'Pick a match', 'Browse upcoming CS2 matches from the biggest tournaments.'],
  ['02', 'Make your call', 'Choose the winner and predict the final map score.'],
  ['03', 'Earn points', 'Get rewarded when your picks match the result.'],
  ['04', 'Climb the table', 'Compare your form with friends and the community.'],
  ['05', 'Play every event', 'Follow your picks and progress all season long.'],
]

function HomePage() {
  const [matches,setMatches]=useState<Match[]>([]);const [leaders,setLeaders]=useState<LeaderboardEntry[]>([]);const [matchError,setMatchError]=useState('');const [matchesLoading,setMatchesLoading]=useState(true)
  useEffect(()=>{getMatches({search:'',status:'upcoming',tournament:'',team:'',bestOf:'',from:'',to:'',region:'',sort:'begin_at',page:1,pageSize:3}).then(r=>setMatches(r.matches)).catch(e=>setMatchError(e instanceof Error?e.message:'Could not load matches.')).finally(()=>setMatchesLoading(false));listLeaderboard().then(setLeaders).catch(()=>{})},[])
  return (
    <>
      <div className="demo-banner wrap"><span className="demo-dot" /> LIVE CS2 PICK’EM <span>Real match data · Community predictions · No money, just points.</span></div>
      <section className="hero wrap">
        <div className="hero-photo" aria-hidden="true" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-kicker"><span className="kicker-line" /> THE CS2 COMMUNITY PICK’EM</div>
          <h1>Read the game.<br /><em>Make your call.</em></h1>
          <p>Predict the match. Collect the points.<br />Prove you know what happens next.</p>
          <div className="hero-actions"><Link className="button button-orange" to="/matches">Explore matches <span>↗</span></Link><Link className="hero-secondary" to="/about">How it works <span>↓</span></Link></div>
        </div>
        <div className="hero-bottom"><span>NO BETS. NO MONEY. JUST GAME SENSE.</span><span>SCROLL TO EXPLORE&nbsp; ↓</span></div>
        <div className="hero-index"><span>01</span><i /> 04</div>
      </section>

      <section className="stats-row wrap" aria-label="League facts">
        <div className="stat-intro"><span className="eyebrow">THE LEAGUE</span><p>A better way to<br />watch the game.</p></div>
        <div className="stat"><strong>CS2</strong><small>professional matches</small></div>
        <div className="stat"><strong>Live</strong><small>fixtures and results</small></div>
        <div className="stat"><strong>0<span>₸</span></strong><small>entry cost · always free</small></div>
        <div className="stat"><strong>100<span>%</span></strong><small>skill, no stakes</small></div>
      </section>

      <section className="events-strip wrap" aria-label="Featured tournaments"><span>FOLLOW THE BIG STAGE</span><div className="event-wordmark word-iem"><b>◉</b> IEM</div><div className="event-wordmark word-blast"><b>✳</b> BLAST</div><div className="event-wordmark word-esl"><b>◈</b> ESL</div><div className="event-wordmark word-pgl"><b>⬡</b> PGL</div><span className="events-caption">AND THE SCENES THAT MAKE THEM</span></section>

      <section className="matches-section wrap" id="matches">
        <SectionHeading eyebrow="THE NEXT CALL IS YOURS" title="Matches to watch" action={<Link className="text-link" to="/matches">All matches <span>↗</span></Link>}>
          Every round is a new chance to get it right.
        </SectionHeading>
        <div className="match-carousel">{matchesLoading?<div className="detail-preview" role="status"><strong>Loading upcoming matches…</strong></div>:matchError?<div className="auth-notice">{matchError} <Link to="/matches">See match center ↗</Link></div>:matches.length?<div className="match-grid">{matches.map(match=><Link className="match-card-link" to={`/matches/${match.id}`} key={match.id}><MatchCard match={match} /></Link>)}</div>:<div className="detail-preview"><strong>No upcoming matches returned.</strong><p>Browse match filters or try again after connecting your PandaScore token.</p></div>}<div className="carousel-controls"><Link className="button button-dark" to="/matches">Browse all matches ↗</Link></div></div>
      </section>

      <section className="how-section wrap" id="how-it-works">
        <div className="how-intro"><span className="eyebrow">NO COMPLICATED RULES</span><h2>How it<br />works<span className="orange-dot">.</span></h2><p>Bring your match knowledge.<br />We’ll take it from there.</p><Link className="button button-light" to="/about">See the scoring rules <span>↗</span></Link></div>
        <div className="how-art"><div className="how-art-grain" /><div className="round-stamp"><span>THE GAME<br />IS YOURS</span><b>✳</b></div><div className="how-art-note"><span>01 — 05</span> SIMPLE STEPS<br />ALL SEASON LONG</div></div>
        <div className="steps-list">{steps.map(([number, title, text]) => <article className="step" key={number}><span className="step-icon">{number}</span><div><h3>{title}</h3><p>{text}</p></div><span className="step-arrow">↗</span></article>)}</div>
      </section>

      <section className="leader-section wrap">
        <div className="leader-heading"><SectionHeading eyebrow="THE COMMUNITY TABLE" title="On the board" /><Link className="text-link" to="/leaderboard">Full leaderboard <span>↗</span></Link></div>
        <div className="leader-layout">
          <div className="leader-feature"><span className="eyebrow">CURRENT #1</span><div className="leader-avatar" style={{ '--avatar-color': '#ff6b1a' } as CSSProperties}>{leaders[0]?.displayName?.slice(0,1).toUpperCase()||'?'}</div><strong>{leaders[0]?.displayName||'No leader yet'}</strong><p>{leaders[0]?'Community season standings':'Be the first to make a pick'}</p><div className="leader-points"><b>{leaders[0]?.points||0}</b><span>PTS</span></div><div className="leader-feature-foot"><span>SEASON LEADER</span><span>↗</span></div></div>
          <div className="leader-list">{leaders.slice(0,5).map((leader, index) => <article className="leader-row" key={leader.uid}><span className={index === 0 ? 'leader-rank rank-top' : 'leader-rank'}>{String(index+1).padStart(2,'0')}</span><span className="leader-avatar small" style={{ '--avatar-color': '#ff6b1a' } as CSSProperties}>{leader.displayName.slice(0, 1).toUpperCase()}</span><div className="leader-user"><strong>{leader.displayName}</strong><small>{leader.correct||0} correct predictions</small></div><span className="leader-score">{leader.points||0}<small> PTS</small></span></article>)}{!leaders.length&&<p className="empty-leaders">Standings will appear after the first members join.</p>}</div>
        </div>
      </section>

      <section className="join-cta wrap"><div><span className="eyebrow">YOUR FIRST PICK IS WAITING</span><h2>Got a read<br />on the game<span className="orange-dot">?</span></h2></div><div className="join-cta-right"><p>No cash. No pressure. Just bragging rights and a leaderboard that remembers.</p><Link className="button button-orange" to="/signup">Join the league <span>↗</span></Link><small>FREE TO PLAY · ALWAYS</small></div><span className="cta-watermark">PC</span></section>
    </>
  )
}

export default HomePage
