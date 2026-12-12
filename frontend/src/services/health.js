import { apiRequest } from './api'

export function checkHealth({ signal } = {}) {
  return apiRequest('/health', { signal, handleUnauthorized: false })
}
