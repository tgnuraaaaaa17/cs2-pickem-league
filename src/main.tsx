import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './styles.css'

if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // A worker caching Vite's source modules can keep stale React code active
    // and make debugging appear broken after a fix. Keep PWA caching for builds.
    void navigator.serviceWorker.getRegistrations().then(registrations => {
      registrations.filter(registration => new URL(registration.scope).origin === window.location.origin)
        .forEach(registration => { void registration.unregister() })
    })
    void caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('pickem-')).map(key => caches.delete(key))))
  } else {
    window.addEventListener('load', () => { void navigator.serviceWorker.register('/service-worker.js').catch(() => undefined) })
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
