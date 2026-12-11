import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setUnauthorizedHandler } from '../services/api'
import {
  clearSession,
  fetchCurrentUser,
  login as loginRequest,
  readSession,
  writeSession,
} from '../services/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [initialSession] = useState(readSession)
  const [session, setSession] = useState(initialSession)
  const [status, setStatus] = useState(initialSession ? 'loading' : 'anonymous')

  // Ao abrir a aplicação, valida o token guardado antes de liberar rotas privadas.
  useEffect(() => {
    if (!initialSession?.accessToken) return undefined

    let active = true

    fetchCurrentUser(initialSession.accessToken)
      .then((profile) => {
        if (!active) return
        const nextSession = {
          ...initialSession,
          user: { ...initialSession.user, ...profile },
        }
        writeSession(nextSession)
        setSession(nextSession)
        setStatus('authenticated')
      })
      .catch((error) => {
        if (!active) return

        if (error.status === 401 || error.status === 403) {
          clearSession()
          setSession(null)
          setStatus('anonymous')
          return
        }

        // Falha de rede: preserva a sessão local e tenta validar novamente depois.
        setStatus('authenticated')
      })

    return () => {
      active = false
    }
  }, [initialSession])

  const login = useCallback(async (email, password) => {
    const nextSession = await loginRequest(email, password)

    let user = nextSession.user

    try {
      const profile = await fetchCurrentUser(nextSession.accessToken)
      user = { ...user, ...profile }
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearSession()
        throw error
      }
      // Sem a validação do perfil, mantém os dados básicos retornados no login.
    }

    const authenticatedSession = { ...nextSession, user }
    writeSession(authenticatedSession)
    setSession(authenticatedSession)
    setStatus('authenticated')
    return authenticatedSession
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
    setStatus('anonymous')
  }, [])

  // Qualquer 401 de uma chamada autenticada encerra a sessão e volta ao login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setSession(null)
      setStatus('anonymous')

      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    })

    return () => setUnauthorizedHandler(null)
  }, [])

  const value = useMemo(
    () => ({
      status,
      session,
      user: session?.user || null,
      login,
      logout,
    }),
    [login, logout, session, status],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
