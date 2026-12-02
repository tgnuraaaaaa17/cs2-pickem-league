import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/SiteLayout'
import { ProtectedRoute } from './components/ProtectedRoute'

const HomePage = lazy(() => import('./pages/HomePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const MatchesPage = lazy(() => import('./pages/MatchesPage'))
const MatchDetailsPage = lazy(() => import('./pages/MatchDetailsPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const PicksPage = lazy(() => import('./pages/PicksPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'))
const OfflinePage = lazy(() => import('./pages/OfflinePage'))

function PageLoader() { return <div className="page-loader" role="status">Loading your next match…</div> }

export default function App() {
  return <Suspense fallback={<PageLoader />}><Routes><Route element={<SiteLayout />}>
    <Route index element={<HomePage />} /><Route path="about" element={<AboutPage />} />
    <Route path="matches" element={<MatchesPage />} /><Route path="matches/:matchId" element={<MatchDetailsPage />} />
    <Route path="login" element={<LoginPage />} /><Route path="signup" element={<SignupPage />} />
    <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
    <Route path="my-picks" element={<ProtectedRoute><PicksPage /></ProtectedRoute>} />
    <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
    <Route path="leaderboard" element={<LeaderboardPage />} /><Route path="offline" element={<OfflinePage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Route></Routes></Suspense>
}
