import { Link } from 'react-router-dom'

function AboutPage() {
  return <section className="placeholder-page"><span className="eyebrow">ABOUT THE LEAGUE</span><h1>Game sense<br />gets its own scoreboard.</h1><p>Pick’em Club is a community prediction league for professional CS2. Follow matches, make your call, and earn points when you read the game right. There are no bets and no real money.</p><div className="rules-grid"><article><b>+3</b><strong>Correct winner</strong><span>Call the team that takes the series.</span></article><article><b>+2</b><strong>Exact score</strong><span>Bonus points for the final BO score.</span></article><article><b>LOCK</b><strong>Match start</strong><span>Edit or delete your pick until play begins.</span></article></div><Link className="button button-dark" to="/matches">Browse matches <span>↗</span></Link></section>
}

export default AboutPage
