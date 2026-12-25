import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiFetch, fetchPublicModels } from './api'
import type { PublicModel, UsageLog, UsageSummary } from './types'

export type TimeRange = 'today' | '24h' | '7d' | '30d' | 'all'

export interface ActivePulse {
  key: string
  model: string
  provider: string
  statusCode: number
  tokens: number
  latencyMs?: number
  startedAt: number
  expiresAt: number
}

const PULSE_TTL_MS = 4500
const POLL_MS = 2500

export function inferProvider(modelSlug: string, catalogMap: Map<string, string>, explicit?: string): string {
  if (explicit) return explicit.toLowerCase()
  const known = catalogMap.get(modelSlug)
  if (known) return known.toLowerCase()
  const s = modelSlug.toLowerCase()
  if (s.includes('/')) return s.split('/')[0]
  if (s.startsWith('gpt-') || s.startsWith('o1') || s.startsWith('o3') || s.startsWith('o4')) return 'openai'
  if (s.startsWith('claude')) return 'anthropic'
  if (s.startsWith('gemini')) return 'gemini'
  if (s.startsWith('deepseek')) return 'deepseek'
  if (s.startsWith('qwen')) return 'alibaba'
  if (s.startsWith('grok')) return 'xai'
  if (s.startsWith('seed')) return 'byteplus'
  if (s.startsWith('hunyuan')) return 'tencent'
  return 'spacehost'
}

export function buildRangeBounds(range: TimeRange): { from: string; to: string } {
  const now = new Date()
  const to = new Date(now.getTime() + 60_000).toISOString() // small buffer for live clock skew
  if (range === 'today') {
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    return { from: start.toISOString(), to }
  }
  if (range === '24h') {
    return { from: new Date(now.getTime() - 24 * 3600_000).toISOString(), to }
  }
  if (range === '7d') {
    return { from: new Date(now.getTime() - 7 * 86400_000).toISOString(), to }
  }
  if (range === '30d') {
    return { from: new Date(now.getTime() - 30 * 86400_000).toISOString(), to }
  }
  return { from: new Date(now.getTime() - 365 * 86400_000).toISOString(), to }
}

interface UseRealtimeUsageOpts {
  isAuthenticated: boolean
  range: TimeRange
  keyFilter: string
  modelFilter: string
  live: boolean
  tz: string
}

export function useRealtimeUsage({
  isAuthenticated,
  range,
  keyFilter,
  modelFilter,
  live,
  tz,
}: UseRealtimeUsageOpts) {
  const [isVisible, setIsVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  )
  const [now, setNow] = useState(() => Date.now())
  const [pulses, setPulses] = useState<Map<string, ActivePulse>>(() => new Map())
  const [recentIncomingIds, setRecentIncomingIds] = useState<Set<string>>(() => new Set())
  const [demoLogs, setDemoLogs] = useState<UsageLog[]>([])
  const [hasNewTick, setHasNewTick] = useState(0)

  const seenIdsRef = useRef<Set<string>>(new Set())
  const initializedRef = useRef(false)
  const demoSeqRef = useRef(1)

  // Track browser visibility so polling pauses in background tabs
  useEffect(() => {
    const onVis = () => setIsVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // 1s ticker for relative timestamps & pulse decay cleanup
  useEffect(() => {
    const timer = window.setInterval(() => {
      const ts = Date.now()
      setNow(ts)
      setPulses((prev) => {
        if (prev.size === 0) return prev
        let changed = false
        const next = new Map<string, ActivePulse>()
        prev.forEach((p, k) => {
          if (p.expiresAt > ts) next.set(k, p)
          else changed = true
        })
        return changed ? next : prev
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const publicModelsQuery = useQuery({
    queryKey: ['public-models'],
    queryFn: fetchPublicModels,
    staleTime: 300_000,
  })

  const catalogMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const m of (publicModelsQuery.data ?? []) as PublicModel[]) {
      map.set(m.id, (m.owned_by || m.provider || 'spacehost').toLowerCase())
    }
    return map
  }, [publicModelsQuery.data])

  // Seed realistic preview data from live /v1/models when logged out
  useEffect(() => {
    if (isAuthenticated || demoLogs.length > 0) return
    const liveModels = publicModelsQuery.data ?? []
    const pickIds =
      liveModels.length >= 4
        ? [
            liveModels.find((m) => m.id.includes('deepseek'))?.id || liveModels[0].id,
            liveModels.find((m) => m.id.includes('qwen'))?.id || liveModels[1].id,
            liveModels.find((m) => m.id.includes('claude'))?.id || liveModels[2].id,
            liveModels.find((m) => m.id.includes('gemini') || m.id.includes('gpt'))?.id || liveModels[3].id,
            liveModels.find((m) => m.id.includes('gpt-'))?.id || liveModels[0].id,
          ].filter((v, i, arr) => arr.indexOf(v) === i)
        : ['deepseek-v4.1-flash', 'qwen3.8-flash', 'claude-sonnet-5', 'gpt-4.1', 'gemini-2.5-flash']

    const baseNow = Date.now()
    const seed: UsageLog[] = Array.from({ length: 14 }, (_, i) => {
      const m = pickIds[i % pickIds.length]
      const p = inferProvider(m, catalogMap)
      const pt = [12400, 38900, 6400, 21300, 91200, 4800][i % 6] + i * 310
      const ct = [420, 1280, 610, 950, 2340, 310][i % 6]
      const cached = i % 2 === 0 ? Math.round(pt * 0.35) : 0
      return {
        id: `demo-${i + 1}`,
        model: m,
        model_slug: m,
        provider: p,
        key_name: i % 3 === 0 ? 'opencode-cli' : 'prod-api',
        prompt_tokens: pt,
        cached_tokens: cached,
        completion_tokens: ct,
        total_tokens: pt + ct,
        cost_nano: Math.round((pt * 0.25 + ct * 1.1) * 1e3),
        latency_ms: 280 + (i % 5) * 140,
        ttft_ms: 110 + (i % 4) * 55,
        status: 200,
        status_code: 200,
        created_at: new Date(baseNow - (i * 42 + 8) * 1000).toISOString(),
      }
    })
    setDemoLogs(seed)
  }, [isAuthenticated, demoLogs.length, publicModelsQuery.data, catalogMap])

  const qs = useMemo(() => {
    const { from, to } = buildRangeBounds(range)
    const sp = new URLSearchParams({ from, to })
    if (modelFilter !== 'all') sp.set('model', modelFilter)
    if (keyFilter !== 'all') sp.set('key', keyFilter)
    return sp.toString()
  }, [range, modelFilter, keyFilter])

  const filtersQuery = useQuery({
    queryKey: ['usage', 'filters'],
    queryFn: () =>
      apiFetch<{ keys?: Array<{ id: string; name: string; revoked?: boolean }>; models?: string[] }>('/usage/filters'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  })

  const logsQuery = useQuery({
    queryKey: ['usage', 'logs', range, keyFilter, modelFilter],
    queryFn: () => {
      const { from, to } = buildRangeBounds(range)
      const sp = new URLSearchParams({ from, to, limit: '40', offset: '0' })
      if (modelFilter !== 'all') sp.set('model', modelFilter)
      if (keyFilter !== 'all') sp.set('key', keyFilter)
      return apiFetch<{ items?: UsageLog[]; logs?: UsageLog[]; data?: UsageLog[]; total?: number }>(`/usage/logs?${sp.toString()}`)
    },
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated && live && isVisible ? POLL_MS : false,
  })

  const summaryQuery = useQuery({
    queryKey: ['usage', 'summary', range, keyFilter, modelFilter, tz, hasNewTick],
    queryFn: () => {
      const { from, to } = buildRangeBounds(range)
      const sp = new URLSearchParams({ from, to, tz })
      if (modelFilter !== 'all') sp.set('model', modelFilter)
      if (keyFilter !== 'all') sp.set('key', keyFilter)
      return apiFetch<UsageSummary>(`/usage/summary?${sp.toString()}`)
    },
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated && live && isVisible ? 10_000 : false,
  })

  const addPulse = useCallback(
    (log: UsageLog) => {
      const model = log.model_slug || log.model || 'unknown'
      const provider = inferProvider(model, catalogMap, log.provider)
      const statusCode = Number(log.status_code ?? log.status ?? 200)
      const tokens = log.total_tokens ?? (log.prompt_tokens ?? 0) + (log.completion_tokens ?? 0)
      const ts = Date.now()
      const pulse: ActivePulse = {
        key: `${log.id}-${ts}`,
        model,
        provider,
        statusCode,
        tokens,
        latencyMs: log.latency_ms,
        startedAt: ts,
        expiresAt: ts + PULSE_TTL_MS,
      }
      setPulses((prev) => {
        const next = new Map(prev)
        next.set(`model:${model}`, pulse)
        next.set(`provider:${provider}`, pulse)
        return next
      })
      setRecentIncomingIds((prev) => {
        const next = new Set(prev)
        next.add(log.id)
        return next
      })
      window.setTimeout(() => {
        setRecentIncomingIds((prev) => {
          if (!prev.has(log.id)) return prev
          const next = new Set(prev)
          next.delete(log.id)
          return next
        })
      }, PULSE_TTL_MS)
    },
    [catalogMap],
  )

  // Reset seen tracking when filter changes
  useEffect(() => {
    initializedRef.current = false
    seenIdsRef.current.clear()
  }, [range, keyFilter, modelFilter, isAuthenticated])

  // Diff real polled logs to light up active connections
  useEffect(() => {
    if (!isAuthenticated) return
    const items = logsQuery.data?.items ?? logsQuery.data?.logs ?? logsQuery.data?.data ?? []
    if (!initializedRef.current) {
      for (const l of items) seenIdsRef.current.add(l.id)
      initializedRef.current = true
      // Pulse the most recent items if they arrived in the last 60s
      const nowMs = Date.now()
      const recent = items.filter((l) => nowMs - new Date(l.created_at).getTime() < 60_000)
      recent.slice(0, 4).forEach(addPulse)
      return
    }
    const fresh: UsageLog[] = []
    for (const l of items) {
      if (!seenIdsRef.current.has(l.id)) {
        seenIdsRef.current.add(l.id)
        fresh.push(l)
      }
    }
    if (fresh.length > 0) {
      fresh.slice(0, 6).forEach(addPulse)
      setHasNewTick((n) => n + 1)
    }
  }, [isAuthenticated, logsQuery.data, addPulse])

  // Manual simulation / demo pulse trigger so users can test glowing edges anytime
  const triggerPulse = useCallback(
    (forcedStatus?: number) => {
      const candidateModels =
        demoLogs.length > 0
          ? [...new Set(demoLogs.map((l) => l.model_slug || l.model || 'qwen3.8-flash'))]
          : ['deepseek-v4.1-flash', 'qwen3.8-flash', 'claude-sonnet-5', 'gemini-2.5-flash']
      const realModels = isAuthenticated
        ? [...new Set((logsQuery.data?.items ?? logsQuery.data?.logs ?? logsQuery.data?.data ?? []).map((l) => l.model_slug || l.model || 'qwen3.8-flash'))]
        : []
      const pool = realModels.length > 0 ? realModels : candidateModels
      const idx = demoSeqRef.current++
      const chosen = pool[idx % pool.length]
      const provider = inferProvider(chosen, catalogMap)
      const statusCode = forcedStatus ?? (idx % 9 === 0 ? 429 : 200)
      const pt = 2400 + ((idx * 3719) % 48000)
      const ct = 180 + ((idx * 811) % 2400)
      const cached = idx % 2 === 0 ? Math.round(pt * 0.4) : 0
      const fakeLog: UsageLog = {
        id: `sim-${Date.now()}-${idx}`,
        model: chosen,
        model_slug: chosen,
        provider,
        key_name: 'live-test',
        prompt_tokens: pt,
        cached_tokens: cached,
        completion_tokens: ct,
        total_tokens: pt + ct,
        cost_nano: Math.round((pt * 0.22 + ct * 0.95) * 1e3),
        latency_ms: statusCode === 429 ? 90 : 240 + ((idx * 173) % 920),
        ttft_ms: 95 + ((idx * 47) % 260),
        status: statusCode,
        status_code: statusCode,
        created_at: new Date().toISOString(),
      }
      if (!isAuthenticated) {
        setDemoLogs((prev) => [fakeLog, ...prev].slice(0, 40))
      }
      addPulse(fakeLog)
    },
    [isAuthenticated, demoLogs, logsQuery.data, catalogMap, addPulse],
  )

  // Gentle auto-pulse in preview mode so users immediately see the living connection
  useEffect(() => {
    if (isAuthenticated || !live || !isVisible || demoLogs.length === 0) return
    const t = window.setTimeout(() => triggerPulse(200), 900)
    const interval = window.setInterval(() => triggerPulse(), 3800)
    return () => {
      window.clearTimeout(t)
      window.clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, live, isVisible, demoLogs.length > 0])

  const logs: UsageLog[] = isAuthenticated
    ? logsQuery.data?.items ?? logsQuery.data?.logs ?? logsQuery.data?.data ?? []
    : demoLogs.filter((l) => {
        if (modelFilter !== 'all' && (l.model_slug || l.model) !== modelFilter) return false
        return true
      })

  const summary: UsageSummary | null = useMemo(() => {
    if (isAuthenticated) return summaryQuery.data ?? null
    const promptTokens = logs.reduce((s, l) => s + (l.prompt_tokens ?? 0), 0)
    const cachedTokens = logs.reduce((s, l) => s + (l.cached_tokens ?? 0), 0)
    const completionTokens = logs.reduce((s, l) => s + (l.completion_tokens ?? 0), 0)
    const costNano = logs.reduce((s, l) => s + (l.cost_nano ?? 0), 0)
    return {
      totals: {
        requests: logs.length,
        prompt_tokens: promptTokens,
        cached_tokens: cachedTokens,
        completion_tokens: completionTokens,
        total_tokens: promptTokens + completionTokens,
        cost_nano: costNano,
      },
    }
  }, [isAuthenticated, summaryQuery.data, logs])

  const availableModels = useMemo(() => {
    if (isAuthenticated && filtersQuery.data?.models?.length) return filtersQuery.data.models
    return [...new Set(logs.map((l) => l.model_slug || l.model).filter(Boolean) as string[])]
  }, [isAuthenticated, filtersQuery.data, logs])

  return {
    logs,
    summary,
    filters: filtersQuery.data,
    availableModels,
    catalogMap,
    pulses,
    recentIncomingIds,
    now,
    qs,
    isLoading: isAuthenticated && logsQuery.isLoading,
    isFetching: isAuthenticated && logsQuery.isFetching,
    isError: isAuthenticated && logsQuery.isError,
    error: logsQuery.error,
    isVisible,
    triggerPulse,
    refetchAll: () => {
      void logsQuery.refetch()
      void summaryQuery.refetch()
    },
  }
}
