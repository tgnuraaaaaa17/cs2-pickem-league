import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { logout } from '../services/authService'

const mainLinks = [
  { to: '/matches', label: 'Matches' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/about', label: 'How it works' },
]

export function SiteLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/')
    } catch {
      // Firebase errors will be visible on the next sign-in attempt.
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header wrap">
        <Link className="brand" to="/" aria-label="Pick'em Club home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-copy"><strong>PICK’EM CLUB</strong><small>CS2 COMMUNITY LEAGUE</small></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          {mainLinks.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{item.label}</NavLink>)}
        </nav>
        <div className="header-actions">
          {user ? <><Link className="login-link" to="/profile">{user.displayName || user.email}</Link><button className="login-link logout-link" onClick={handleLogout} type="button">Log out</button></> : <Link className="login-link" to="/login">Log in</Link>}
          {user ? <Link className="button button-orange header-cta" to="/dashboard">My dashboard <span>↗</span></Link> : <Link className="button button-orange header-cta" to="/signup">Join the league <span>↗</span></Link>}
          <Link className="menu-button" to="/matches" aria-label="Browse matches">☰</Link>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer wrap">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-copy"><strong>PICK’EM CLUB</strong><small>CS2 COMMUNITY LEAGUE</small></span>
        </Link>
        <p>All the competition. None of the pressure.<br /><span>Community predictions for CS2 esports — no money, just points.</span></p>
        <div className="footer-links"><Link to="/about">About</Link><Link to="/matches">Matches</Link><Link to="/login">Log in</Link></div>
        <small className="copyright">© 2026 Pick’em Club</small>
      </footer>
    </div>
  )
}
