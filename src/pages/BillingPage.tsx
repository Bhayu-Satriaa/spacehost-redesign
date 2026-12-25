import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CreditCard, Plus, Ticket } from 'lucide-react'
import { apiFetch, apiPost, apiPut } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDateTime, formatMoney, formatNano, unitToNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useToast } from '../lib/toast'
import type { BillingConfig, BillingTransaction, TopupOrder } from '../lib/types'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'

export function BillingPage() {
  const { user, isAuthenticated, refreshUser } = useAuth()
  const { lang, tr } = useI18n()
  const toast = useToast()
  const qc = useQueryClient()

  const [topupOpen, setTopupOpen] = useState(false)
  const [redeemOpen, setRedeemOpen] = useState(false)
  const [redeemCode, setRedeemCode] = useState('')
  const [amount, setAmount] = useState('50000')
  const [selectedMethod, setSelectedMethod] = useState(0)

  const [alertEnabled, setAlertEnabled] = useState(false)
  const [alertThreshold, setAlertThreshold] = useState('')

  const cfgQuery = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const topupsQuery = useQuery({
    queryKey: ['billing-topups'],
    queryFn: () => apiFetch<{ items?: TopupOrder[]; topups?: TopupOrder[]; data?: TopupOrder[] }>('/billing/topups?limit=15&offset=0'),
    enabled: isAuthenticated,
  })

  const txQuery = useQuery({
    queryKey: ['billing-transactions'],
    queryFn: () => apiFetch<{ items?: BillingTransaction[]; transactions?: BillingTransaction[]; data?: BillingTransaction[] }>('/billing/transactions?limit=20&offset=0'),
    enabled: isAuthenticated,
  })

  const cfg = cfgQuery.data
  const currency = cfg?.currency || 'usd'
  const idrRate = cfg?.idr_per_usd || 18400
  const methods = cfg?.methods ?? []
  const activeMethod = methods[selectedMethod] ?? methods[0]
  const balanceNano = user?.balance_nano ?? user?.credit_balance_nano ?? 0

  const redeemMutation = useMutation({
    mutationFn: () => apiPost('/billing/redeem', { code: redeemCode.trim() }),
    onSuccess: () => {
      toast.ok(tr('Kode voucher berhasil diredeem!', 'Voucher redeemed!'))
      setRedeemCode('')
      setRedeemOpen(false)
      qc.invalidateQueries({ queryKey: ['billing-transactions'] })
      qc.invalidateQueries({ queryKey: ['free-tokens'] })
      void refreshUser()
    },
    onError: (e) => toast.err(tr('Gagal redeem kode', 'Redeem failed'), e instanceof Error ? e.message : ''),
  })

  const createTopup = useMutation({
    mutationFn: () => {
      const numeric = Number(amount)
      const isPayIdr = (activeMethod?.pay_currency || currency).toLowerCase() === 'idr'
      return apiPost<{ payment_link_url?: string; order_id?: string }>('/billing/topups', {
        ...(isPayIdr ? { amount_idr: numeric } : { amount_nano: unitToNano(numeric) }),
        ...(activeMethod
          ? { method: activeMethod.method, pay_currency: activeMethod.pay_currency, provider: activeMethod.provider }
          : {}),
      })
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['billing-topups'] })
      setTopupOpen(false)
      toast.ok(tr('Invoice top up dibuat', 'Top-up invoice created'))
      if (res.payment_link_url) {
        window.open(res.payment_link_url, '_blank', 'noopener,noreferrer')
      }
    },
    onError: (e) => toast.err(tr('Gagal membuat top up', 'Failed to create top-up'), e instanceof Error ? e.message : ''),
  })

  const saveAlert = useMutation({
    mutationFn: () =>
      apiPut('/me/notifications', {
        low_balance_alert: alertEnabled,
        low_balance_threshold_nano: alertThreshold === '' ? null : unitToNano(Number(alertThreshold)),
      }),
    onSuccess: () => toast.ok(tr('Preferensi notifikasi disimpan', 'Notification preferences saved')),
    onError: (e) => toast.err(tr('Gagal menyimpan', 'Save failed'), e instanceof Error ? e.message : ''),
  })

  const topups = topupsQuery.data?.items ?? topupsQuery.data?.topups ?? topupsQuery.data?.data ?? []
  const txs = txQuery.data?.items ?? txQuery.data?.transactions ?? txQuery.data?.data ?? []

  return (
    <div className="stack-xl">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">CREDITS // BILLING</div>
          <h1 className="page-title">{tr('Kredit & Billing', 'Credits & Billing')}</h1>
          <p className="page-desc">
            {tr(
              'Isi saldo menggunakan QRIS atau redeem voucher kredit untuk pemakaian API pay-per-token.',
              'Top up via QRIS or redeem credit vouchers for pay-per-token API usage.',
            )}
          </p>
        </div>
        {isAuthenticated && (
          <div className="page-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setRedeemOpen(true)}>
              <Ticket size={14} />
              <span>{tr('Redeem Kode', 'Redeem Code')}</span>
            </button>
            <button type="button" className="btn btn-brand" onClick={() => setTopupOpen(true)}>
              <Plus size={14} />
              <span>{tr('Top Up Saldo', 'Add Credits')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Public billing rate info */}
      <div className="metric-strip">
        <div className="metric-cell">
          <div className="metric-label">{tr('Saldo Saat Ini', 'Current Balance')}</div>
          <div className="metric-value">{isAuthenticated ? formatNano(balanceNano, currency, idrRate) : '—'}</div>
          <div className="metric-sub">{currency.toUpperCase()}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Minimal Top Up', 'Min Top-Up')}</div>
          <div className="metric-value">{formatMoney(cfg?.min_topup_idr ?? 10000, 'idr')}</div>
          <div className="metric-sub">≈ {formatMoney(cfg?.min_topup_usd ?? 5, 'usd')}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Metode Lokal', 'Payment Method')}</div>
          <div className="metric-value">{activeMethod?.name || 'QRIS'}</div>
          <div className="metric-sub">{tr('Fee 0%', '0% fee')}</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">{tr('Kurs Acuan', 'Exchange Rate')}</div>
          <div className="metric-value">{new Intl.NumberFormat('id-ID').format(idrRate)}</div>
          <div className="metric-sub">IDR / 1 USD</div>
        </div>
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<CreditCard size={24} />}
          title={tr('Login untuk mengelola saldo', 'Sign in to manage credits')}
          description={tr(
            'Top up QRIS, redeem kode promo, dan riwayat transaksi tersedia setelah login.',
            'QRIS top-ups, voucher redemption, and billing history are available after signing in.',
          )}
          action={
            <Link to="/login?next=/billing" className="btn btn-brand">
              {tr('Masuk', 'Sign In')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="editorial-block editorial-block--tight">
            <div>
              <h2 className="editorial-label">{tr('Notifikasi Saldo Rendah', 'Low Balance Alert')}</h2>
              <p className="editorial-sub">
                {tr('Terima peringatan email saat saldo menipis.', 'Get an email alert when your balance runs low.')}
              </p>
            </div>
            <div className="panel panel-body stack-md" style={{ maxWidth: '30rem' }}>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={alertEnabled}
                  onChange={(e) => setAlertEnabled(e.target.checked)}
                  className="sr-only"
                />
                <span className="switch-track" />
                <span>{tr('Aktifkan peringatan saldo rendah', 'Enable low balance alert')}</span>
              </label>
              <div className="row">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input input-mono"
                  style={{ maxWidth: '14rem' }}
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(e.target.value)}
                  placeholder={`${currency.toUpperCase()} threshold`}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => saveAlert.mutate()}
                  disabled={saveAlert.isPending}
                >
                  {tr('Simpan', 'Save')}
                </button>
              </div>
            </div>
          </div>

          <div className="stack-sm">
            <h2 style={{ fontSize: 'var(--fs-h2)' }}>{tr('Riwayat Top Up', 'Top-Up Orders')}</h2>
            {topups.length === 0 ? (
              <div className="panel panel-body muted mono" style={{ fontSize: 'var(--fs-micro)' }}>
                {tr('Belum ada order top up.', 'No top-up orders yet.')}
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>{tr('Tanggal', 'Date')}</th>
                      <th>{tr('Metode', 'Method')}</th>
                      <th className="num">{tr('Nominal', 'Amount')}</th>
                      <th className="num">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topups.map((t) => (
                      <tr key={t.order_id}>
                        <td className="mono">{t.order_id}</td>
                        <td className="mono muted" style={{ fontSize: 'var(--fs-micro)' }}>
                          {formatDateTime(t.created_at, lang)}
                        </td>
                        <td className="mono">{t.payment_method || 'QRIS'}</td>
                        <td className="num">
                          {t.amount_idr ? formatMoney(t.amount_idr, 'idr') : formatNano(t.amount_nano, currency, idrRate)}
                        </td>
                        <td className="num">
                          <span className={`badge ${t.status === 'paid' ? 'badge-ok' : t.status === 'pending' ? 'badge-warn' : ''}`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="stack-sm">
            <h2 style={{ fontSize: 'var(--fs-h2)' }}>{tr('Mutasi Kredit', 'Credit Transactions')}</h2>
            {txs.length === 0 ? (
              <div className="panel panel-body muted mono" style={{ fontSize: 'var(--fs-micro)' }}>
                {tr('Belum ada mutasi transaksi.', 'No transactions yet.')}
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{tr('Tanggal', 'Date')}</th>
                      <th>{tr('Tipe', 'Type')}</th>
                      <th>{tr('Deskripsi', 'Description')}</th>
                      <th className="num">{tr('Jumlah', 'Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txs.map((tx) => (
                      <tr key={tx.id}>
                        <td className="mono muted" style={{ fontSize: 'var(--fs-micro)' }}>
                          {formatDateTime(tx.created_at, lang)}
                        </td>
                        <td>
                          <span className="badge">{tx.type}</span>
                        </td>
                        <td>{tx.description || tx.reference || '—'}</td>
                        <td className="num" style={{ color: tx.amount_nano >= 0 ? 'var(--status-ok)' : 'var(--text-strong)' }}>
                          {tx.amount_nano >= 0 ? '+' : ''}
                          {formatNano(tx.amount_nano, currency, idrRate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Top Up Modal */}
      <Modal
        open={topupOpen}
        title={tr('Top Up Saldo', 'Add Credits')}
        onClose={() => setTopupOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setTopupOpen(false)}>
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="button"
              className="btn btn-brand"
              onClick={() => createTopup.mutate()}
              disabled={createTopup.isPending || !amount}
            >
              {createTopup.isPending ? tr('Membuat invoice...', 'Creating invoice...') : tr('Lanjut Pembayaran', 'Continue')}
            </button>
          </>
        }
      >
        <div className="stack-md">
          {methods.length > 0 && (
            <div className="field">
              <label className="field-label">{tr('Metode Pembayaran', 'Payment Method')}</label>
              <div className="chip-row">
                {methods.map((m, i) => (
                  <button
                    key={m.method}
                    type="button"
                    className={`chip ${selectedMethod === i ? 'active' : ''}`}
                    onClick={() => setSelectedMethod(i)}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="field">
            <label className="field-label" htmlFor="topup-amt">
              {tr('Nominal Top Up (IDR)', 'Top-Up Amount (IDR)')}
            </label>
            <input
              id="topup-amt"
              type="number"
              className="input input-mono"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min={cfg?.min_topup_idr ?? 10000}
            />
            <div className="chip-row" style={{ marginTop: '0.35rem' }}>
              {[25000, 50000, 100000, 250000].map((v) => (
                <button key={v} type="button" className="chip" onClick={() => setAmount(String(v))}>
                  Rp{v / 1000}K
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Redeem Modal */}
      <Modal
        open={redeemOpen}
        title={tr('Redeem Kode Voucher', 'Redeem Voucher Code')}
        onClose={() => setRedeemOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setRedeemOpen(false)}>
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="submit"
              form="redeem-form"
              className="btn btn-brand"
              disabled={!redeemCode.trim() || redeemMutation.isPending}
            >
              {redeemMutation.isPending ? tr('Memproses...', 'Redeeming...') : tr('Redeem', 'Redeem')}
            </button>
          </>
        }
      >
        <form
          id="redeem-form"
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            redeemMutation.mutate()
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="redeem-code">
              {tr('Kode Voucher / Promo', 'Voucher / Promo Code')}
            </label>
            <input
              id="redeem-code"
              className="input input-mono"
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value)}
              placeholder="SH-XXXX-XXXX"
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  )
}
