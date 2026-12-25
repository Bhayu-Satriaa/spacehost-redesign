import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Gift } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatCompact, formatDateTime } from '../lib/format'
import { useI18n } from '../lib/i18n'
import type { FreeTokenAllocation } from '../lib/types'
import { EmptyState } from '../components/EmptyState'

export function FreeTokensPage() {
  const { isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()

  const query = useQuery({
    queryKey: ['free-tokens'],
    queryFn: () => apiFetch<FreeTokenAllocation[] | { allocations?: FreeTokenAllocation[]; items?: FreeTokenAllocation[]; data?: FreeTokenAllocation[] }>('/me/free-tokens'),
    enabled: isAuthenticated,
  })

  const list = Array.isArray(query.data)
    ? query.data
    : query.data?.allocations ?? query.data?.items ?? query.data?.data ?? []

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">FREE TIER // QUOTA</div>
          <h1 className="page-title">{tr('Token Gratis', 'Free Tokens')}</h1>
          <p className="page-desc">
            {tr(
              'Pantau alokasi kuota gratis harian/bulanan serta model yang termasuk dalam free tier.',
              'Track daily or monthly free token allocations and eligible models.',
            )}
          </p>
        </div>
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<Gift size={24} />}
          title={tr('Login untuk mengecek kuota gratis', 'Sign in to check free quota')}
          description={tr(
            'Daftar gratis untuk mendapatkan akses ke alokasi token percobaan.',
            'Create a free account to inspect and use available free token allocations.',
          )}
          action={
            <Link to="/register" className="btn btn-brand">
              {tr('Daftar Gratis', 'Start Free')}
            </Link>
          }
        />
      ) : query.isLoading ? (
        <div className="panel panel-body mono muted">{tr('Memuat kuota gratis...', 'Loading free tokens...')}</div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Gift size={24} />}
          title={tr('Belum ada alokasi token gratis', 'No free token allocations yet')}
          description={tr(
            'Anda tetap dapat menukarkan kode voucher di halaman Kredit & Billing.',
            'You can still redeem voucher codes on the Credits & Billing page.',
          )}
          action={
            <Link to="/billing" className="btn btn-secondary btn-sm">
              {tr('Redeem Voucher', 'Redeem Voucher')}
            </Link>
          }
        />
      ) : (
        <div className="pkg-grid">
          {list.map((a) => {
            const pct = a.token_amount > 0 ? Math.min(100, Math.round((a.tokens_used / a.token_amount) * 100)) : 0
            const left = Math.max(0, a.token_amount - a.tokens_used)
            return (
              <div key={a.id} className="pkg-card">
                <div className="row-between">
                  <h2 style={{ fontSize: 'var(--fs-ui)' }}>{a.name}</h2>
                  <span className={`badge ${left > 0 ? 'badge-ok' : ''}`}>{a.period}</span>
                </div>
                {a.description && <p className="muted" style={{ fontSize: 'var(--fs-meta)' }}>{a.description}</p>}
                <div className="stack-xs">
                  <div className="row-between mono" style={{ fontSize: 'var(--fs-micro)' }}>
                    <span>{formatCompact(left)} {tr('tersisa', 'left')}</span>
                    <span className="faint">{pct}%</span>
                  </div>
                  <div className="meter-track">
                    <div className={`meter-fill ${pct > 85 ? 'meter-fill--warn' : 'meter-fill--ok'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
                {a.model_slugs && a.model_slugs.length > 0 && (
                  <div className="chip-row">
                    {a.model_slugs.map((m) => (
                      <span key={m} className="badge">
                        {m}
                      </span>
                    ))}
                  </div>
                )}
                {a.resets_at && (
                  <div className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
                    Reset: {formatDateTime(a.resets_at, lang)}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
