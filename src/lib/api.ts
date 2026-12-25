import type { PublicModel } from './types'

const TOKEN_KEY = 'sumorouter.token'
const REF_KEY = 'sumorouter.ref'

export const tokenStorage = {
  get: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      // ignore storage errors
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      // ignore storage errors
    }
  },
}

export const referralStorage = {
  get: (): string | null => {
    try {
      const raw = localStorage.getItem(REF_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as { code?: string; at?: number }
      if (!parsed.code) return null
      if (parsed.at && Date.now() - parsed.at > 30 * 864e5) {
        localStorage.removeItem(REF_KEY)
        return null
      }
      return parsed.code
    } catch {
      return null
    }
  },
  set: (code: string) => {
    try {
      localStorage.setItem(REF_KEY, JSON.stringify({ code, at: Date.now() }))
    } catch {
      // ignore
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(REF_KEY)
    } catch {
      // ignore
    }
  },
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStorage.get()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((init.headers as Record<string, string>) || {}),
  }

  const res = await fetch(`/api${path}`, {
    ...init,
    headers,
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStorage.clear()
    }
    const msg =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'object' && data.error && 'message' in data.error
        ? String((data.error as { message?: unknown }).message)
        : null) ||
      (data && typeof data === 'object' && 'message' in data ? String((data as { message?: unknown }).message) : null) ||
      res.statusText ||
      `HTTP ${res.status}`
    throw new ApiError(res.status, msg)
  }
  return data as T
}

export const apiPost = <T = unknown>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined })

export const apiPut = <T = unknown>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined })

export const apiDelete = <T = unknown>(path: string) => apiFetch<T>(path, { method: 'DELETE' })

/** Public models endpoint (/v1/models) — works without login. */
export async function fetchPublicModels(): Promise<PublicModel[]> {
  const res = await fetch('/v1/models')
  if (!res.ok) throw new ApiError(res.status, `Gagal memuat model (${res.status})`)
  const json = (await res.json()) as { data?: PublicModel[] }
  return Array.isArray(json.data) ? json.data : []
}

export interface StreamHandlers {
  onDelta: (text: string) => void
  onReasoning: (text: string) => void
  onUsage: (usage: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
    cost_nano?: number
  }) => void
}

/** SSE streaming client for SpaceHost Playground (/api/playground/chat/completions). */
export async function streamPlaygroundChat(
  payload: {
    model: string
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
    temperature?: number
    max_tokens?: number
  },
  signal: AbortSignal,
  handlers: StreamHandlers,
): Promise<void> {
  const token = tokenStorage.get()
  const res = await fetch('/api/playground/chat/completions', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ ...payload, stream: true }),
  })

  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => null)
    throw new ApiError(
      res.status,
      err?.error?.message || `HTTP ${res.status} — login diperlukan untuk menjalankan Playground.`,
    )
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let nl: number
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim()
      buffer = buffer.slice(nl + 1)
      if (!line.startsWith('data:')) continue
      const raw = line.slice(5).trim()
      if (!raw || raw === '[DONE]') continue
      let chunk: Record<string, unknown>
      try {
        chunk = JSON.parse(raw) as Record<string, unknown>
      } catch {
        continue
      }
      if (chunk.object === 'sumorouter.billing' && chunk.usage) {
        handlers.onUsage(chunk.usage as StreamHandlers['onUsage'] extends (u: infer U) => void ? U : never)
        continue
      }
      if (chunk.error) {
        const em = (chunk.error as { message?: string }).message || 'Stream error'
        throw new Error(em)
      }
      const choices = chunk.choices as Array<{ delta?: { content?: string; reasoning_content?: string; reasoning?: string } }> | undefined
      const delta = choices?.[0]?.delta
      const reasoning = delta?.reasoning_content ?? delta?.reasoning
      if (reasoning) handlers.onReasoning(reasoning)
      if (delta?.content) handlers.onDelta(delta.content)
      if (chunk.usage && typeof chunk.usage === 'object') {
        const u = chunk.usage as { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number; cost_nano?: number }
        if (typeof u.prompt_tokens === 'number' || typeof u.completion_tokens === 'number') {
          handlers.onUsage(u)
        }
      }
    }
  }
}

export const API_BASE_URL = 'https://ai.spacehost.co.id/v1'
