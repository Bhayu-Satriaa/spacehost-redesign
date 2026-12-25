import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, Pause, Play, RefreshCw, Zap } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatCompact, formatDateTime, formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useRealtimeUsage, type TimeRange } from '../lib/useRealtimeUsage'
import type { BillingConfig, UsageLog } from '../lib/types'
import { RealtimeRequestFeed } from '../components/RealtimeRequestFeed'
import { RequestDetailModal } from '../components/RequestDetailModal'
import { UsageTopologyGraph, type TopologyGroupMode } from '../components/UsageTopologyGraph'

const RANGES: Array<{ id: TimeRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '24h', label: '24h' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'all', label: 'All' },
]

export function UsagePage() {
  const { user, isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()

  const [view, setView] = useState<'overview' | 'details'>('overview')
  const [range, setRange] = useState<TimeRange>('24h')
  const [selectedModel, setSelectedModel] = useState('all')
  const [selectedKey, setSelectedKey] = useState('all')
  const [groupMode, setGroupMode] = useState<TopologyGroupMode>('model')
  const [live, setLive] = useState(true)
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [detailLog, setDetailLog] = useState<UsageLog | null>(null)

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'

  const billingCfg = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const rt = useRealtimeUsage({
    isAuthenticated,
    range,
    keyFilter: selectedKey,
    modelFilter: selectedModel,
    live,
    tz,
  })

  const currency = billingCfg.data?.currency || 'usd'
  const idrRate = rt.summary?.idr_per_usd || billingCfg.data?.idr_per_usd || 18400
  const totals = rt.summary?.totals

  const modelBreakdown = useMemo(() => {
    const map = new Map<string, { requests: number; input: number; output: number; costNano: number }>()
    for (const l of rt.logs) {
      const m = l.model_slug || l.model || 'unknown'
      const cur = map.get(m) ?? { requests: 0, input: 0, output: 0, costNano: 0 }
      cur.requests += 1
      cur.input += l.prompt_tokens ?? 0
      cur.output += l.completion_tokens ?? 0
      cur.costNano += l.cost_nano ?? 0
      map.set(m, cur)
    }
    return [...map.entries()].sort((a, b) => b[1].requests - a[1].requests)
  }, [rt.logs])

  const hubName = isAuthenticated ? user?.name || user?.email?.split('@')[0] || 'You' : 'SpaceHost User'
  const hubSub = isAuthenticated ? user?.email || 'active session' : 'preview mode'

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">ANALYTICS // REALTIME USAGE</div>
          <h1 className="page-title">{tr('Usage & Koneksi Live', 'Usage & Live Topology')}</h1>
          <p className="page-desc">
            {tr(
              `Pantau aliran request secara real-time antara akun Anda dan model aktif (${tz}).`,
              `Monitor live request flow between your account and active models (${tz}).`,
            )}
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => rt.triggerPulse(200)}
            title={tr('Picu animasi koneksi menyala', 'Trigger a glowing connection pulse')}
          >
            <Zap size={13} style={{ color: 'var(--brand)' }} />
            <span>{tr('Simulasi', 'Test Pulse')}</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${live ? 'btn-brand' : 'btn-secondary'}`}
            onClick={() => setLive((v) => !v)}
          >
            {live ? <Pause size={12} /> : <Play size={12} />}
            <span>{live ? 'LIVE' : 'PAUSED'}</span>
          </button>

          {isAuthenticated && (
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-icon"
              onClick={rt.refetchAll}
              title={tr('Muat ulang', 'Refresh')}
              aria-label={tr('Muat ulang', 'Refresh')}
            >
              <RefreshCw size={13} className={rt.isFetching ? 'spin' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* Preview Mode Banner when logged out */}
      {!isAuthenticated && (
        <div className="alert alert-brand row-between">
          <span style={{ fontSize: 'var(--fs-meta)' }}>
            <Activity size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6, color: 'var(--brand)' }} />
            {tr(
              'Mode pratinjau live menggunakan daftar model asli /v1/models. Masuk untuk melihat trafik real-time akun Anda.',
              'Live preview mode seeded from real /v1/models. Sign in to stream your account traffic.',
            )}
          </span>
          <Link to="/login?next=/usage" className="btn btn-brand btn-sm">
            {tr('Masuk', 'Sign In')}
          </Link>
        </div>
      )}

      {/* Error notice if live polling fails */}
      {isAuthenticated && rt.isError && (
        <div className="alert alert-err">
          {tr('Gagal memuat log real-time:', 'Failed to load live logs:')}{' '}
          {rt.error instanceof Error ? rt.error.message : 'Unknown error'}
        </div>
      )}

      {/* Control Bar (Overview / Details + Time Ranges + Filters) */}
      <div className="usage-toolbar">
        <div className="row" style={{ gap: '0.6rem' }}>
          <div className="chip-row" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'overview'}
              className={`chip ${view === 'overview' ? 'active' : ''}`}
              onClick={() => setView('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'details'}
              className={`chip ${view === 'details' ? 'active' : ''}`}
              onClick={() => setView('details')}
            >
              Details
            </button>
          </div>

          {isAuthenticated && (
            <>
              <select
                className="select input-mono"
                style={{ width: 'auto', minWidth: '9.5rem', height: '1.9rem', fontSize: 'var(--fs-micro)' }}
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
              >
                <option value="all">{tr('Semua Key', 'All Keys')}</option>
                <option value="playground">Playground</option>
                {(rt.filters?.keys ?? []).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                    {k.revoked ? ' (revoked)' : ''}
                  </option>
                ))}
              </select>
              <select
                className="select input-mono"
                style={{ width: 'auto', minWidth: '10.5rem', height: '1.9rem', fontSize: 'var(--fs-micro)' }}
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
              >
                <option value="all">{tr('Semua Model', 'All Models')}</option>
                {rt.availableModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="chip-row">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`chip ${range === r.id ? 'active' : ''}`}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5-Column KPI Summary Strip */}
      <div className="metric-strip metric-strip--5">
        <div className="metric-cell">
          <div className="metric-label">{tr('Total Requests', 'Total Requests')}</div>
          <div className="metric-value">{formatCompact(totals?.requests ?? rt.logs.length)}</div>
          <div className="metric-sub">{range}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Input Tokens', 'Total Input Tokens')}</div>
          <div className="metric-value">{formatCompact(totals?.prompt_tokens ?? 0)}</div>
          <div className="metric-sub">prompt</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Cached Tokens', 'Cached Tokens')}</div>
          <div className="metric-value" style={{ color: 'var(--brand)' }}>
            {formatCompact(totals?.cached_tokens ?? 0)}
          </div>
          <div className="metric-sub">cache hit</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Output Tokens', 'Output Tokens')}</div>
          <div className="metric-value" style={{ color: 'var(--status-ok)' }}>
            {formatCompact(totals?.completion_tokens ?? 0)}
          </div>
          <div className="metric-sub">completion</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Est. Biaya', 'Est. Cost')}</div>
          <div className="metric-value">
            {formatNano(totals?.cost_nano ?? 0, currency, idrRate)}
          </div>
          <div className="metric-sub">
            {currency === 'idr' ? 'IDR' : `≈ ${formatNano(totals?.cost_nano ?? 0, 'idr', idrRate)}`}
          </div>
        </div>
      </div>

      {/* Overview: Realtime Topology + Live Request Feed */}
      {view === 'overview' ? (
        <div className="usage-live-grid">
          <UsageTopologyGraph
            hubName={hubName}
            hubSub={hubSub}
            logs={rt.logs}
            catalogMap={rt.catalogMap}
            pulses={rt.pulses}
            groupMode={groupMode}
            onGroupModeChange={setGroupMode}
            hoveredTarget={hoveredTarget}
            selectedTarget={selectedNode}
            onHoverTarget={setHoveredTarget}
            onSelectTarget={setSelectedNode}
            live={live}
          />
          <RealtimeRequestFeed
            logs={rt.logs}
            catalogMap={rt.catalogMap}
            groupMode={groupMode}
            now={rt.now}
            incomingIds={rt.recentIncomingIds}
            hoveredTarget={hoveredTarget}
            selectedTarget={selectedNode}
            onHoverTarget={setHoveredTarget}
            onSelectLog={setDetailLog}
            live={live}
          />
        </div>
      ) : (
        /* Details: Model breakdown + full request log table */
        <div className="stack-lg">
          {modelBreakdown.length > 0 && (
            <div className="stack-sm">
              <h2 style={{ fontSize: 'var(--fs-h2)' }}>{tr('Ringkasan per Model', 'Breakdown by Model')}</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th className="num">Requests</th>
                      <th className="num">Input</th>
                      <th className="num">Output</th>
                      <th className="num">{tr('Biaya', 'Cost')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modelBreakdown.map(([model, s]) => (
                      <tr key={model}>
                        <td className="mono" style={{ fontWeight: 600 }}>{model}</td>
                        <td className="num">{formatCompact(s.requests)}</td>
                        <td className="num">{formatCompact(s.input)}</td>
                        <td className="num">{formatCompact(s.output)}</td>
                        <td className="num">{formatNano(s.costNano, currency, idrRate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="stack-sm">
            <h2 style={{ fontSize: 'var(--fs-h2)' }}>{tr('Semua Log Request', 'All Request Logs')}</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Waktu', 'Time')}</th>
                    <th>Model</th>
                    <th>Key</th>
                    <th className="num">In / Out</th>
                    <th className="num">{tr('Latensi', 'Latency')}</th>
                    <th className="num">{tr('Biaya', 'Cost')}</th>
                    <th className="num">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rt.logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-weak)' }}>
                        {tr('Belum ada log pada rentang waktu ini.', 'No logs found for this time range.')}
                      </td>
                    </tr>
                  ) : (
                    rt.logs.map((l) => {
                      const st = Number(l.status_code ?? l.status ?? 200)
                      return (
                        <tr
                          key={l.id}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setDetailLog(l)}
                        >
                          <td className="mono muted" style={{ fontSize: 'var(--fs-micro)' }}>
                            {formatDateTime(l.created_at, lang)}
                          </td>
                          <td className="mono">{l.model_slug || l.model || '—'}</td>
                          <td className="mono muted" style={{ fontSize: 'var(--fs-micro)' }}>
                            {l.api_key_name || l.key_name || (l.source === 'playground' ? 'Playground' : '—')}
                          </td>
                          <td className="num">
                            {formatCompact(l.prompt_tokens ?? 0)} / {formatCompact(l.completion_tokens ?? 0)}
                          </td>
                          <td className="num muted">{l.latency_ms != null ? `${l.latency_ms}ms` : '—'}</td>
                          <td className="num">{formatNano(l.cost_nano ?? 0, currency, idrRate)}</td>
                          <td className="num">
                            <span className={`badge ${st >= 400 && st !== 429 ? 'badge-err' : st === 429 ? 'badge-warn' : 'badge-ok'}`}>
                              {st}
                            </span>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <RequestDetailModal
        log={detailLog}
        isAuthenticated={isAuthenticated}
        currency={currency}
        idrRate={idrRate}
        onClose={() => setDetailLog(null)}
      />
    </div>
  )
}
