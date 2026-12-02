import { lazy, Suspense } from 'react'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'

// Vite removes these imports and their complete dependency trees from production.
const DesignSystemPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DesignSystemPage'))
  : null

// Dashboard demonstrativo, com dados fictícios salvos apenas no navegador.
// Não é um módulo operacional nem está integrado ao backend. Fica restrito ao
// desenvolvimento até a definição da estratégia do dashboard real.
const DashboardPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })))
  : null

export function App() {
  const path = window.location.pathname
  if (import.meta.env.DEV && path === '/design-system') {
    return <Suspense fallback={<p role="status">Carregando biblioteca…</p>}><DesignSystemPage /></Suspense>
  }
  if (import.meta.env.DEV && path === '/dashboard') {
    return <Suspense fallback={<p role="status">Carregando dashboard demonstrativo…</p>}><DashboardPage /></Suspense>
  }
  if (path === '/login') return <LoginPage />
  return <LandingPage />
}
