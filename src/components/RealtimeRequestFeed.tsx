import { formatCompact } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { inferProvider } from '../lib/useRealtimeUsage'
import type { UsageLog } from '../lib/types'
import type { TopologyGroupMode } from './UsageTopologyGraph'

function relativeTime(iso: string, now: number, lang: 'id' | 'en'): string {
  const diffSec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000))
  if (diffSec < 3) return lang === 'id' ? 'baru saja' : 'just now'
  if (diffSec < 60) return lang === 'id' ? `${diffSec}d lalu` : `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return lang === 'id' ? `${diffMin}m lalu` : `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return lang === 'id' ? `${diffHr}j lalu` : `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  return lang === 'id' ? `${diffDay}h lalu` : `${diffDay}d ago`
}

export function RealtimeRequestFeed({
  logs,
  catalogMap,
  groupMode,
  now,
  incomingIds,
  hoveredTarget,
  selectedTarget,
  onHoverTarget,
  onSelectLog,
  live,
}: {
  logs: UsageLog[]
  catalogMap: Map<string, string>
  groupMode: TopologyGroupMode
  now: number
  incomingIds: Set<string>
  hoveredTarget: string | null
  selectedTarget: string | null
  onHoverTarget: (id: string | null) => void
  onSelectLog: (log: UsageLog) => void
  live: boolean
}) {
  const { lang, tr } = useI18n()

  const visible = selectedTarget
    ? logs.filter((l) => {
        const m = l.model_slug || l.model || 'unknown'
        const p = inferProvider(m, catalogMap, l.provider)
        return (groupMode === 'model' ? m : p) === selectedTarget
      })
    : logs

  return (
    <div className="feed-panel">
      <div className="feed-head">
        <span className="mono">{tr('REQUEST TERBARU', 'RECENT REQUESTS')}</span>
        <span className="topo-meta-pill" style={{ padding: '0.15rem 0.45rem' }}>
          <span className={`topo-dot ${live ? 'ok' : ''}`} />
          <span>{live ? 'LIVE' : 'PAUSED'}</span>
        </span>
      </div>

      <div className="feed-col-header mono">
        <span>Model</span>
        <span style={{ textAlign: 'right' }}>In / Out</span>
        <span style={{ textAlign: 'right' }}>{tr('Waktu', 'When')}</span>
      </div>

      <div className="feed-list">
        {visible.length === 0 ? (
          <div className="mono faint" style={{ padding: '2.25rem 1rem', textAlign: 'center', fontSize: 'var(--fs-micro)' }}>
            {tr('Belum ada request masuk.', 'No requests yet.')}
          </div>
        ) : (
          visible.slice(0, 35).map((log) => {
            const model = log.model_slug || log.model || 'unknown'
            const provider = inferProvider(model, catalogMap, log.provider)
            const targetKey = groupMode === 'model' ? model : provider
            const st = Number(log.status_code ?? log.status ?? 200)
            const isIncoming = incomingIds.has(log.id)
            const isHovered = hoveredTarget === targetKey
            const dotClass = st >= 400 && st !== 429 ? 'err' : st === 429 ? 'warn' : 'ok'

            return (
              <button
                key={log.id}
                type="button"
                className={`feed-row ${isIncoming ? 'is-new' : ''} ${isHovered ? 'is-hover' : ''}`}
                onMouseEnter={() => onHoverTarget(targetKey)}
                onMouseLeave={() => onHoverTarget(null)}
                onClick={() => onSelectLog(log)}
                title={`${model} (${st})`}
              >
                <span className="feed-model">
                  <span className={`feed-dot feed-dot--${dotClass}`} />
                  <span className="feed-model-text">{model}</span>
                </span>
                <span className="feed-tokens tnum">
                  <span className="feed-in">{formatCompact(log.prompt_tokens ?? 0)}↑</span>{' '}
                  <span className="feed-out">{formatCompact(log.completion_tokens ?? 0)}↓</span>
                </span>
                <span className="feed-when tnum">{relativeTime(log.created_at, now, lang)}</span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
