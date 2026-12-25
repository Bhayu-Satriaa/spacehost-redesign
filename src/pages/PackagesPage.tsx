import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Package } from 'lucide-react'
import { apiFetch, apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatCompact, formatMoney, formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useToast } from '../lib/toast'
import type { BillingConfig, PackageItem } from '../lib/types'
import { EmptyState } from '../components/EmptyState'

export function PackagesPage() {
  const { isAuthenticated, refreshUser } = useAuth()
  const { tr } = useI18n()
  const toast = useToast()
  const qc = useQueryClient()

  const cfgQuery = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const pkgQuery = useQuery({
    queryKey: ['packages'],
    queryFn: () => apiFetch<{ packages?: PackageItem[]; catalog?: PackageItem[]; data?: PackageItem[] }>('/packages'),
    enabled: isAuthenticated,
  })

  const buyPkg = useMutation({
    mutationFn: (pkg: PackageItem) => apiPost(`/packages/${pkg.id}/buy`, { method: 'balance' }),
    onSuccess: () => {
      toast.ok(tr('Paket berhasil dibeli', 'Package purchased'))
      qc.invalidateQueries({ queryKey: ['packages'] })
      void refreshUser()
    },
    onError: (e) => toast.err(tr('Gagal membeli paket', 'Purchase failed'), e instanceof Error ? e.message : ''),
  })

  const currency = cfgQuery.data?.currency || 'usd'
  const idrRate = cfgQuery.data?.idr_per_usd || 18400
  const items = pkgQuery.data?.packages ?? pkgQuery.data?.catalog ?? pkgQuery.data?.data ?? []

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">PLANS // PACKAGES</div>
          <h1 className="page-title">{tr('Paket Token', 'Token Packages')}</h1>
          <p className="page-desc">
            {tr(
              'Paket kuota token berkala dengan harga lebih hemat untuk pemakaian intensif.',
              'Bundled token quotas with discounted pricing for heavy workloads.',
            )}
          </p>
        </div>
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<Package size={24} />}
          title={tr('Login untuk melihat paket', 'Sign in to view packages')}
          description={tr(
            'Katalog paket aktif, sisa kuota, dan riwayat pembelian muncul setelah Anda masuk.',
            'Available token bundles, active quotas, and purchase history appear after signing in.',
          )}
          action={
            <Link to="/login?next=/packages" className="btn btn-brand">
              {tr('Masuk', 'Sign In')}
            </Link>
          }
        />
      ) : pkgQuery.isLoading ? (
        <div className="panel panel-body mono muted">{tr('Memuat paket...', 'Loading packages...')}</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package size={24} />}
          title={tr('Belum ada paket aktif', 'No active packages')}
          description={tr(
            'Gunakan saldo pay-per-token langsung atau cek kembali nanti.',
            'Use pay-per-token balance credits or check back later.',
          )}
          action={
            <Link to="/billing" className="btn btn-secondary btn-sm">
              {tr('Ke Kredit & Billing', 'Go to Billing')}
            </Link>
          }
        />
      ) : (
        <div className="pkg-grid">
          {items.map((p, i) => (
            <div key={p.id} className={`pkg-card ${i === 1 ? 'pkg-card--featured' : ''}`}>
              <div className="row-between">
                <h2 style={{ fontSize: 'var(--fs-ui)' }}>{p.name}</h2>
                {p.period && <span className="badge badge-brand">{p.period}</span>}
              </div>
              {p.description && <p className="muted" style={{ fontSize: 'var(--fs-meta)' }}>{p.description}</p>}
              <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--text-strong)' }}>
                {p.price_idr
                  ? formatMoney(p.price_idr, 'idr')
                  : formatNano(p.price_nano ?? 0, currency, idrRate)}
              </div>
              {p.token_amount && (
                <div className="mono faint" style={{ fontSize: 'var(--fs-micro)' }}>
                  {formatCompact(p.token_amount)} tokens
                </div>
              )}
              <button
                type="button"
                className={`btn ${i === 1 ? 'btn-brand' : 'btn-primary'} btn-full`}
                style={{ marginTop: 'auto' }}
                disabled={p.can_buy === false || buyPkg.isPending}
                onClick={() => buyPkg.mutate(p)}
              >
                {p.owned ? tr('Aktif', 'Active') : tr('Beli dengan Saldo', 'Buy with Balance')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
