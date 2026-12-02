import { Link } from 'react-router-dom'

function NotFoundPage() {
  return <section className="placeholder-page not-found"><span className="eyebrow">404 · WRONG SERVER</span><h1>This round<br />isn’t on the map.</h1><p>That page may have moved, or the URL might have a typo.</p><Link className="button button-dark" to="/">Back to home <span>↗</span></Link></section>
}

export default NotFoundPage
