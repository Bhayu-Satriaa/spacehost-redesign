import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import { formatCompact, formatDateTime, formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import type { UsageLog } from '../lib/types'
import { Modal } from './Modal'

export function RequestDetailModal({
  log,
  isAuthenticated,
  currency,
  idrRate,
  onClose,
}: {
  log: UsageLog | null
  isAuthenticated: boolean
  currency: string
  idrRate: number
  onClose: () => void
}) {
  const { lang, tr } = useI18n()

  const detailQuery = useQuery({
    queryKey: ['usage', 'log', log?.id],
    queryFn: () => apiFetch<UsageLog>(`/usage/logs/${log!.id}`),
    enabled: Boolean(log && isAuthenticated && !log.id.startsWith('sim-') && !log.id.startsWith('demo-')),
    staleTime: Infinity,
  })

  const item = detailQuery.data ?? log
  const statusCode = Number(item?.status_code ?? item?.status ?? 200)
  const isErr = statusCode >= 400
  const cacheHitPct =
    item && item.prompt_tokens && item.prompt_tokens > 0 && item.cached_tokens
      ? Math.round((item.cached_tokens / item.prompt_tokens) * 100)
      : 0

  return (
    <Modal
      open={Boolean(log)}
      large
      title={tr('Detail Request', 'Request Detail')}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
          {tr('Tutup', 'Close')}
        </button>
      }
    >
      {item && (
        <div className="stack-md">
          <div className="row-between">
            <div>
              <div className="mono" style={{ fontWeight: 600, fontSize: 'var(--fs-ui)' }}>
                {item.model_slug || item.model || '—'}
              </div>
              <div className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
                {item.id} · {formatDateTime(item.created_at, lang)}
              </div>
            </div>
            <span className={`badge ${isErr ? 'badge-err' : statusCode === 429 ? 'badge-warn' : 'badge-ok'}`}>
              HTTP {statusCode}
            </span>
          </div>

          <div className="metric-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            <div className="metric-cell">
              <div className="metric-label">Input</div>
              <div className="metric-value" style={{ fontSize: '1.15rem' }}>
                {formatCompact(item.prompt_tokens ?? 0)}
              </div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Cached</div>
              <div className="metric-value" style={{ fontSize: '1.15rem', color: 'var(--brand)' }}>
                {formatCompact(item.cached_tokens ?? 0)}
              </div>
              {cacheHitPct > 0 && <div className="metric-sub">{cacheHitPct}% hit</div>}
            </div>
            <div className="metric-cell">
              <div className="metric-label">Output</div>
              <div className="metric-value" style={{ fontSize: '1.15rem', color: 'var(--status-ok)' }}>
                {formatCompact(item.completion_tokens ?? 0)}
              </div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">{tr('Biaya', 'Cost')}</div>
              <div className="metric-value" style={{ fontSize: '1.15rem' }}>
                {formatNano(item.cost_nano ?? 0, currency, idrRate)}
              </div>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <tbody>
                <tr>
                  <td className="mono muted">API Key</td>
                  <td className="mono">
                    {item.api_key_name || item.key_name || (item.source === 'playground' ? 'Playground' : '—')}
                  </td>
                </tr>
                <tr>
                  <td className="mono muted">{tr('Latensi Total', 'Total Latency')}</td>
                  <td className="mono">{item.latency_ms != null ? `${item.latency_ms} ms` : '—'}</td>
                </tr>
                <tr>
                  <td className="mono muted">TTFT</td>
                  <td className="mono">{item.ttft_ms != null ? `${item.ttft_ms} ms` : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {Boolean(item.upstream_error) && (
            <div className="alert alert-err">
              <pre className="mono" style={{ fontSize: 'var(--fs-2xs)', whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(item.upstream_error, null, 2)}
              </pre>
            </div>
          )}

          {item.cost_breakdown && (
            <div className="console-band">
              <div className="console-band-head">cost_breakdown</div>
              <pre className="console-pre" style={{ fontSize: '0.74rem' }}>
                {JSON.stringify(item.cost_breakdown, null, 2)}
              </pre>
            </div>
          )}

          {item.request_params && Object.keys(item.request_params).length > 0 && (
            <div className="console-band">
              <div className="console-band-head">request_params</div>
              <pre className="console-pre" style={{ fontSize: '0.74rem' }}>
                {JSON.stringify(item.request_params, null, 2)}
              </pre>
            </div>
          )}

          {detailQuery.isFetching && (
            <div className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
              {tr('Memuat detail lengkap dari server...', 'Loading full trace from server...')}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
