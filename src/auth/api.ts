export type SessionUser = {
  id: string
  email: string
}

export type ProgressPayload = {
  completedLessonIds: string[]
  bookmarkedLessonIds: string[]
  depth: 'quick' | 'deep' | 'interview'
  language: 'en' | 'hi'
}

export type SignupResult = {
  ok: boolean
  message: string
  devVerificationUrl?: string
}

let csrfToken: string | null = null
let refreshInflight: Promise<boolean> | null = null

async function refreshSession(): Promise<boolean> {
  if (!refreshInflight) {
    refreshInflight = (async () => {
      const refreshed = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      })
      if (!refreshed.ok) return false
      const data = await readBody(refreshed)
      if (data && typeof data === 'object' && 'csrfToken' in data && typeof data.csrfToken === 'string') {
        csrfToken = data.csrfToken
        return true
      }
      return false
    })().finally(() => {
      refreshInflight = null
    })
  }
  return refreshInflight
}

export function clearCsrf(): void {
  csrfToken = null
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function safeError(value: unknown, status: number): ApiError {
  if (typeof value === 'string' && value.length > 0 && value.length < 200 && !/[<>]/.test(value)) {
    return new ApiError(value, status)
  }
  return new ApiError('Request failed.', status)
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

async function send(path: string, init: RequestInit, retry: boolean): Promise<Response> {
  const headers = new Headers(init.headers)
  const method = (init.method || 'GET').toUpperCase()
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json')
  if (method !== 'GET' && method !== 'HEAD' && csrfToken) headers.set('x-csrf-token', csrfToken)

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
    signal: init.signal ?? AbortSignal.timeout(20_000),
  })

  if (
    response.status === 401 &&
    retry &&
    path !== '/api/auth/refresh' &&
    path !== '/api/auth/session' &&
    path !== '/api/auth/signin' &&
    path !== '/api/auth/signup'
  ) {
    const refreshed = await refreshSession()
    if (refreshed) return send(path, init, false)
  }

  return response
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await send(path, init, true)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('The server took too long to respond. Please try again.', 0)
    }
    throw new ApiError(
      import.meta.env.DEV
        ? 'Cannot reach the local API. Start it with pnpm server.'
        : 'The API connection failed. Check your connection and try again; if this continues, inspect the failed request in DevTools.',
      0,
    )
  }
  const data = await readBody(response)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data ? data.error : undefined
    throw safeError(message, response.status)
  }
  return data as T
}

export async function loadPreCsrf(): Promise<void> {
  const data = await request<{ csrfToken: string }>('/api/auth/csrf')
  csrfToken = data.csrfToken
}

let sessionInflight: Promise<{ user: SessionUser; csrfToken: string } | null> | null = null

async function loadSessionOnce(): Promise<{ user: SessionUser; csrfToken: string } | null> {
  let response: Response
  try {
    response = await fetch('/api/auth/session', { credentials: 'include' })
  } catch {
    throw new ApiError('Cannot reach the server. Start it with pnpm server.', 0)
  }
  if (response.status === 401) {
    csrfToken = null
    return null
  }
  const data = await readBody(response)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data ? data.error : undefined
    throw safeError(message, response.status)
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('user' in data) ||
    !('csrfToken' in data) ||
    typeof data.csrfToken !== 'string'
  ) {
    throw new ApiError('Request failed.', response.status)
  }
  csrfToken = data.csrfToken
  return data as { user: SessionUser; csrfToken: string }
}

export function loadSession(): Promise<{ user: SessionUser; csrfToken: string } | null> {
  if (!sessionInflight) {
    sessionInflight = loadSessionOnce().finally(() => {
      sessionInflight = null
    })
  }
  return sessionInflight
}

export async function signup(email: string, password: string): Promise<SignupResult> {
  return request<SignupResult>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function signin(email: string, password: string): Promise<{ user: SessionUser }> {
  const data = await request<{ user: SessionUser; csrfToken: string }>('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  csrfToken = data.csrfToken
  return { user: data.user }
}

export async function signinWithGoogle(idToken: string): Promise<{ user: SessionUser }> {
  const data = await request<{ user: SessionUser; csrfToken: string }>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  })
  csrfToken = data.csrfToken
  return { user: data.user }
}

export async function logout(): Promise<void> {
  await request('/api/auth/logout', { method: 'POST' })
  csrfToken = null
}

export async function pingPresence(): Promise<void> {
  await request('/api/presence/ping', { method: 'POST' })
}

export async function getProgress(): Promise<ProgressPayload> {
  return request<ProgressPayload>('/api/me/progress')
}

export async function saveProgress(progress: ProgressPayload): Promise<ProgressPayload> {
  return request<ProgressPayload>('/api/me/progress', {
    method: 'PUT',
    body: JSON.stringify(progress),
  })
}

export function safeDevLink(url: string | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.origin !== window.location.origin) return null
    if (parsed.pathname !== '/api/auth/verify') return null
    return parsed.toString()
  } catch {
    return null
  }
}
