import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Share2 } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import type { AffiliateInfo, BillingConfig } from '../lib/types'
import { CopyBar } from '../components/CopyBar'
import { EmptyState } from '../components/EmptyState'

export function AffiliatePage() {
  const { isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()

  const cfgQuery = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })
  const affQuery = useQuery({
    queryKey: ['affiliate'],
    queryFn: () => apiFetch<AffiliateInfo>('/me/affiliate'),
    enabled: isAuthenticated,
  })

  const currency = cfgQuery.data?.currency || 'usd'
  const idrRate = cfgQuery.data?.idr_per_usd || 18400
  const data = affQuery.data
  const refUrl = data?.referral_url || (data?.code ? `${window.location.origin}/register?ref=${data.code}` : '')

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">PARTNER // AFFILIATE</div>
          <h1 className="page-title">{tr('Program Afiliasi', 'Affiliate Program')}</h1>
          <p className="page-desc">
            {tr(
              'Bagikan tautan referral Anda dan dapatkan komisi dari setiap top up pengguna baru.',
              'Share your referral link and earn commission on every new user top-up.',
            )}
          </p>
        </div>
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<Share2 size={24} />}
          title={tr('Login untuk mengambil link referral', 'Sign in to access referral links')}
          description={tr(
            'Kode referral unik dan laporan komisi tersedia di dashboard akun Anda.',
            'Your unique referral code and commission stats live inside your account.',
          )}
          action={
            <Link to="/login?next=/affiliate" className="btn btn-brand">
              {tr('Masuk', 'Sign In')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="metric-strip">
            <div className="metric-cell">
              <div className="metric-label">{tr('Komisi', 'Commission')}</div>
              <div className="metric-value">{data?.commission_percent ?? 0}%</div>
              <div className="metric-sub">per top up</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Referrals</div>
              <div className="metric-value">{data?.referrals_count ?? 0}</div>
              <div className="metric-sub">{tr('terdaftar', 'signed up')}</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">{tr('Total Komisi', 'Total Earned')}</div>
              <div className="metric-value">{formatNano(data?.total_earned_nano ?? 0, currency, idrRate)}</div>
              <div className="metric-sub">{currency.toUpperCase()}</div>
            </div>
            <div className="metric-cell">
              <div className="metric-label">Pending</div>
              <div className="metric-value">{formatNano(data?.pending_nano ?? 0, currency, idrRate)}</div>
              <div className="metric-sub">{tr('menunggu cair', 'pending')}</div>
            </div>
          </div>

          {refUrl && <CopyBar prefix="REF URL" value={refUrl} />}

          {(data?.referrals?.length ?? 0) > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Pengguna', 'User')}</th>
                    <th>{tr('Bergabung', 'Joined')}</th>
                    <th className="num">{tr('Komisi', 'Earned')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.referrals?.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.email || r.name || r.id}</td>
                      <td className="mono muted">{formatDate(r.created_at, lang)}</td>
                      <td className="num">{formatNano(r.earned_nano ?? 0, currency, idrRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
