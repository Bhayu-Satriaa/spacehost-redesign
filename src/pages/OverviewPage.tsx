import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, KeyRound, Play, Plus } from 'lucide-react'
import { API_BASE_URL, apiFetch, fetchPublicModels } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatCompact, formatDateTime, formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import type { ApiKey, BillingConfig, UsageLog } from '../lib/types'
import { CopyBar } from '../components/CopyBar'
import { EmptyState } from '../components/EmptyState'

export function OverviewPage() {
  const { user, isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()

  const billingCfg = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const modelsQuery = useQuery({
    queryKey: ['public-models'],
    queryFn: fetchPublicModels,
    staleTime: 300_000,
  })

  const keysQuery = useQuery({
    queryKey: ['keys', 'preview'],
    queryFn: () => apiFetch<{ items?: ApiKey[]; keys?: ApiKey[]; data?: ApiKey[]; total?: number }>('/keys?limit=1'),
    enabled: isAuthenticated,
  })

  const logsQuery = useQuery({
    queryKey: ['usage-logs', 'recent'],
    queryFn: () => apiFetch<{ items?: UsageLog[]; logs?: UsageLog[]; data?: UsageLog[] }>('/usage/logs?limit=5'),
    enabled: isAuthenticated,
  })

  const currency = billingCfg.data?.currency || 'usd'
  const idrRate = billingCfg.data?.idr_per_usd || 18400
  const balanceNano = user?.balance_nano ?? user?.credit_balance_nano ?? 0
  const totalKeys = keysQuery.data?.total ?? keysQuery.data?.items?.length ?? keysQuery.data?.keys?.length ?? keysQuery.data?.data?.length ?? 0
  const recentLogs = logsQuery.data?.items ?? logsQuery.data?.logs ?? logsQuery.data?.data ?? []

  return (
    <div className="stack-xl">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">CONSOLE // OVERVIEW</div>
          <h1 className="page-title">
            {isAuthenticated
              ? tr(`Halo, ${user?.name || 'Developer'}`, `Welcome, ${user?.name || 'Developer'}`)
              : tr('Ringkasan SpaceHost Console', 'SpaceHost Console Overview')}
          </h1>
          <p className="page-desc">
            {tr(
              'Pantau saldo, jumlah API key aktif, katalog model, dan log request terbaru dalam satu layar.',
              'Monitor your balance, active API keys, model catalog, and recent request logs in one view.',
            )}
          </p>
        </div>
        <div className="page-actions">
          <Link to="/playground" className="btn btn-secondary">
            <Play size={13} />
            <span>Playground</span>
          </Link>
          <Link to={isAuthenticated ? '/keys' : '/login'} className="btn btn-primary">
            <Plus size={14} />
            <span>{isAuthenticated ? tr('Buat API Key', 'New API Key') : tr('Masuk Console', 'Sign In')}</span>
          </Link>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="alert alert-brand row-between">
          <span>
            {tr(
              'Anda sedang melihat pratinjau publik. Masuk untuk mengelola API key, kredit, dan riwayat penggunaan.',
              'You are viewing a public preview. Sign in to manage API keys, credits, and usage history.',
            )}
          </span>
          <Link to="/login" className="btn btn-brand btn-sm">
            {tr('Masuk', 'Sign In')}
          </Link>
        </div>
      )}

      {/* Flat hairline metric strip */}
      <div className="metric-strip">
        <div className="metric-cell">
          <div className="metric-label">{tr('Saldo Kredit', 'Credit Balance')}</div>
          <div className="metric-value">{isAuthenticated ? formatNano(balanceNano, currency, idrRate) : '—'}</div>
          <div className="metric-sub">
            <Link to="/billing" className="text-link">
              {tr('Top up saldo →', 'Add credits →')}
            </Link>
          </div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('API Key Aktif', 'Active API Keys')}</div>
          <div className="metric-value">{isAuthenticated ? totalKeys : '—'}</div>
          <div className="metric-sub">
            <Link to="/keys" className="text-link">
              {tr('Kelola key →', 'Manage keys →')}
            </Link>
          </div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Model Tersedia', 'Models Available')}</div>
          <div className="metric-value">{modelsQuery.data?.length ?? '55'}</div>
          <div className="metric-sub">
            <Link to="/models" className="text-link">
              {tr('Lihat katalog →', 'Browse catalog →')}
            </Link>
          </div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Kurs Acuan', 'Reference Rate')}</div>
          <div className="metric-value tnum">
            {new Intl.NumberFormat('id-ID').format(idrRate)}
          </div>
          <div className="metric-sub">IDR / 1 USD · QRIS</div>
        </div>
      </div>

      {/* Endpoint bar */}
      <div className="editorial-block editorial-block--tight">
        <div>
          <h2 className="editorial-label">{tr('Base Endpoint', 'Base Endpoint')}</h2>
          <p className="editorial-sub">
            {tr('Kompatibel penuh dengan OpenAI SDK & CLI agent.', 'Drop-in compatible with OpenAI SDKs and CLI agents.')}
          </p>
        </div>
        <div className="stack-sm">
          <CopyBar prefix="BASE" value={API_BASE_URL} />
          <div className="row">
            <Link to="/quickstart" className="btn btn-secondary btn-sm">
              Quickstart <ArrowRight size={12} />
            </Link>
            <Link to="/integrations" className="btn btn-ghost btn-sm">
              {tr('15 Integrasi', '15 Integrations')}
            </Link>
            <Link to="/docs" className="btn btn-ghost btn-sm">
              API Docs
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Logs */}
      <div className="editorial-block editorial-block--tight">
        <div>
          <h2 className="editorial-label">{tr('Aktivitas terbaru', 'Recent activity')}</h2>
          <p className="editorial-sub">
            {tr('5 panggilan API terakhir pada akun Anda.', 'Last 5 API requests on your account.')}
          </p>
        </div>
        <div>
          {!isAuthenticated ? (
            <EmptyState
              icon={<KeyRound size={22} />}
              title={tr('Login untuk melihat aktivitas', 'Sign in to inspect logs')}
              description={tr(
                'Log token, biaya per request, dan latensi akan muncul di sini setelah Anda login.',
                'Token counts, per-request cost, and latency appear here once signed in.',
              )}
              action={
                <Link to="/login" className="btn btn-primary btn-sm">
                  {tr('Masuk', 'Sign In')}
                </Link>
              }
            />
          ) : recentLogs.length === 0 ? (
            <EmptyState
              title={tr('Belum ada request tercatat', 'No requests recorded yet')}
              description={tr(
                'Kirim prompt pertama Anda lewat Playground atau API key.',
                'Send your first prompt from Playground or with an API key.',
              )}
              action={
                <Link to="/playground" className="btn btn-brand btn-sm">
                  {tr('Coba Playground', 'Open Playground')}
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Waktu', 'Time')}</th>
                    <th>Model</th>
                    <th className="num">Token</th>
                    <th className="num">{tr('Biaya', 'Cost')}</th>
                    <th className="num">{tr('Status', 'Status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="mono" style={{ fontSize: 'var(--fs-micro)', color: 'var(--text-weak)' }}>
                        {formatDateTime(log.created_at, lang)}
                      </td>
                      <td className="mono">{log.model_slug || log.model || '—'}</td>
                      <td className="num">{formatCompact(log.total_tokens ?? (log.prompt_tokens ?? 0) + (log.completion_tokens ?? 0))}</td>
                      <td className="num">{formatNano(log.cost_nano, currency, idrRate)}</td>
                      <td className="num">
                        <span className={`badge ${Number(log.status_code ?? log.status ?? 200) < 400 ? 'badge-ok' : 'badge-err'}`}>
                          {log.status_code ?? log.status ?? '200'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
