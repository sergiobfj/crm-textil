const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function errorMessage(payload, status) {
  const detail = payload?.detail

  if (typeof detail === 'string' && detail.trim()) {
    return status === 401 ? 'E-mail ou senha inválidos.' : detail
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => (typeof item?.msg === 'string' ? item.msg : ''))
      .filter(Boolean)
    if (messages.length) return messages.join(' ')
  }

  if (status === 401) return 'E-mail ou senha inválidos.'
  return 'Não foi possível concluir a solicitação. Tente novamente.'
}

export async function apiRequest(path, { method = 'GET', body, token, signal, handleUnauthorized = true } = {}) {
  const headers = { Accept: 'application/json' }

  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está em execução.',
      0,
    )
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    if (response.status === 401 && handleUnauthorized) unauthorizedHandler?.()
    throw new ApiError(errorMessage(payload, response.status), response.status)
  }

  return payload
}
