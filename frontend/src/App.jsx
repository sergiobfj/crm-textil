import { lazy, Suspense, useEffect } from 'react'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'

const DesignSystemPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DesignSystemPage'))
  : null

// Dashboard demonstrativo, com dados fictícios salvos apenas no navegador.
// Não é um módulo operacional. A rota exige sessão válida e continua restrita
// ao desenvolvimento até a definição da estratégia do dashboard real.
const DashboardPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })))
  : null

function RouteStatus({ children }) {
  return <p role="status">{children}</p>
}

function Redirect({ to }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])

  return <RouteStatus>Redirecionando…</RouteStatus>
}

function AppRoutes() {
  const { status } = useAuth()
  const path = window.location.pathname
  const isDev = import.meta.env.DEV

  if (isDev && path === '/design-system') {
    return <Suspense fallback={<RouteStatus>Carregando biblioteca…</RouteStatus>}><DesignSystemPage /></Suspense>
  }

  if (isDev && path === '/dashboard') {
    if (status === 'loading') return <RouteStatus>Verificando sessão…</RouteStatus>
    if (status !== 'authenticated') return <Redirect to="/login" />
    return <Suspense fallback={<RouteStatus>Carregando dashboard demonstrativo…</RouteStatus>}><DashboardPage /></Suspense>
  }

  if (path === '/login') {
    if (status === 'loading') return <RouteStatus>Verificando sessão…</RouteStatus>
    if (status === 'authenticated') return <Redirect to={isDev ? '/dashboard' : '/'} />
    return <LoginPage />
  }

  // Não depende da sessão: o link do e-mail traz o próprio token de recuperação.
  if (path === '/redefinir-senha') return <ResetPasswordPage />

  return <LandingPage />
}

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
