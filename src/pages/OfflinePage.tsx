import { Link } from 'react-router-dom'
function OfflinePage(){return <section className="placeholder-page"><span className="eyebrow">CONNECTION INTERRUPTED</span><h1>You’re offline.</h1><p>The app shell is available. Reconnect to load live match data and submit predictions.</p><Link className="button button-dark" to="/matches">Try matches again ↗</Link></section>}
export default OfflinePage
