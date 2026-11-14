import { lazy, Suspense } from 'react'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'

// Vite removes this import and its complete dependency tree from production.
const DesignSystemPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DesignSystemPage'))
  : null

export function App() {
  const path = window.location.pathname
  if (import.meta.env.DEV && path === '/design-system') {
    return <Suspense fallback={<p role="status">Carregando biblioteca…</p>}><DesignSystemPage /></Suspense>
  }
  if (path === '/login') return <LoginPage />
  return <LandingPage />
}
