import { apiRequest } from './api'

// A sessão fica restrita à aba atual e desaparece ao fechá-la.
const SESSION_KEY = 'fio-auth-session'

export function readSession() {
  try {
    const stored = window.sessionStorage.getItem(SESSION_KEY)
    if (!stored) return null

    const session = JSON.parse(stored)
    if (!session?.accessToken) return null

    return session
  } catch {
    return null
  }
}

export function writeSession(session) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Sem armazenamento disponível a sessão continua apenas em memória.
  }
}

export function clearSession() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Nada a limpar quando o armazenamento está indisponível.
  }
}

export async function login(email, password) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
    handleUnauthorized: false,
  })

  const session = {
    accessToken: data?.session?.access_token || null,
    user: data?.user || null,
  }

  if (!session.accessToken) {
    throw new Error('O servidor não retornou uma sessão válida.')
  }

  writeSession(session)
  return session
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', { token, handleUnauthorized: false })
}

export function requestPasswordRecovery(email) {
  return apiRequest('/auth/recover', {
    method: 'POST',
    body: { email },
    handleUnauthorized: false,
  })
}

export function resetPassword(token, password) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { password },
    token,
    handleUnauthorized: false,
  })
}
