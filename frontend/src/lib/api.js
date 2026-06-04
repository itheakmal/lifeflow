const TOKEN_KEY = 'lifeflo_token'
const USER_KEY = 'lifeflo_user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  else localStorage.removeItem(USER_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * @param {string} path — e.g. `/auth/login` (prefix `/api` added by Vite proxy)
 * @param {RequestInit & { json?: unknown }} options
 */
export async function apiFetch(path, options = {}) {
  const { json, ...init } = options
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let body = init.body
  if (json !== undefined) {
    if (json instanceof FormData) {
      body = json
    } else {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(json)
    }
  }

  const res = await fetch(`/api${path}`, { ...init, headers, body })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { error: text || res.statusText }
  }
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : text || res.statusText
    throw new Error(msg || `Request failed (${res.status})`)
  }
  return data
}
