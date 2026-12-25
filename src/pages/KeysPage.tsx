import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { apiDelete, apiFetch, apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatNano, unitToNano } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useToast } from '../lib/toast'
import type { ApiKey, BillingConfig } from '../lib/types'
import { CopyBar } from '../components/CopyBar'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'

export function KeysPage() {
  const { isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()
  const toast = useToast()
  const qc = useQueryClient()

  const [createOpen, setCreateOpen] = useState(false)
  const [newKeySecret, setNewKeySecret] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [limit, setLimit] = useState('')
  const [period, setPeriod] = useState('none')
  const [expiry, setExpiry] = useState('never')
  const [rpm, setRpm] = useState('')
  const [parallel, setParallel] = useState('')
  const [ips, setIps] = useState('')
  const [redact, setRedact] = useState(false)

  const billingCfg = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const keysQuery = useQuery({
    queryKey: ['keys'],
    queryFn: () => apiFetch<{ items?: ApiKey[]; keys?: ApiKey[]; data?: ApiKey[] }>('/keys?limit=50&offset=0'),
    enabled: isAuthenticated,
  })

  const createKey = useMutation({
    mutationFn: () =>
      apiPost<{ key?: string; api_key?: ApiKey }>('/keys', {
        name: name.trim(),
        credit_limit_nano: limit === '' ? null : unitToNano(Number(limit)),
        allowed_models: null,
        budget_period: limit === '' || period === 'none' ? null : period,
        expires_at: expiry === 'never' ? null : new Date(Date.now() + Number(expiry) * 864e5).toISOString(),
        allowed_ips: ips
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        rpm_limit: rpm === '' ? null : Number(rpm),
        max_parallel: parallel === '' ? null : Number(parallel),
        redact_secrets: redact,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['keys'] })
      if (res.key) {
        setNewKeySecret(res.key)
      } else {
        setCreateOpen(false)
        toast.ok(tr('API key dibuat', 'API key created'))
      }
      setName('')
      setLimit('')
      setRpm('')
      setParallel('')
      setIps('')
      setRedact(false)
    },
    onError: (e) => toast.err(tr('Gagal membuat key', 'Failed to create key'), e instanceof Error ? e.message : ''),
  })

  const regenKey = useMutation({
    mutationFn: (id: string) => apiPost<{ key?: string }>(`/keys/${id}/regenerate`, {}),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['keys'] })
      if (res.key) {
        setNewKeySecret(res.key)
        setCreateOpen(true)
      }
      toast.ok(tr('API key di-regenerate', 'API key regenerated'))
    },
    onError: (e) => toast.err(tr('Gagal regenerate key', 'Failed to regenerate key'), e instanceof Error ? e.message : ''),
  })

  const deleteKey = useMutation({
    mutationFn: (id: string) => apiDelete(`/keys/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['keys'] })
      toast.ok(tr('API key dihapus', 'API key revoked'))
    },
    onError: (e) => toast.err(tr('Gagal menghapus key', 'Failed to revoke key'), e instanceof Error ? e.message : ''),
  })

  const keys = keysQuery.data?.items ?? keysQuery.data?.keys ?? keysQuery.data?.data ?? []
  const currency = billingCfg.data?.currency || 'usd'
  const idrRate = billingCfg.data?.idr_per_usd || 18400

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    createKey.mutate()
  }

  const closeModal = () => {
    setCreateOpen(false)
    setNewKeySecret(null)
  }

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">CREDENTIALS // KEYS</div>
          <h1 className="page-title">API Keys</h1>
          <p className="page-desc">
            {tr(
              'Buat dan atur batas budget, IP allowlist, kedaluwarsa, serta rate limit per API key.',
              'Create and scope API keys with budget caps, IP allowlists, expiry, and rate limits.',
            )}
          </p>
        </div>
        {isAuthenticated && (
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={14} />
              <span>{tr('Buat API Key', 'New API Key')}</span>
            </button>
          </div>
        )}
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<KeyRound size={24} />}
          title={tr('Login diperlukan', 'Sign in required')}
          description={tr(
            'Masuk ke akun SpaceHost Anda untuk membuat, memutar ulang, atau mencabut API key.',
            'Sign in to your SpaceHost account to create, rotate, or revoke API keys.',
          )}
          action={
            <Link to="/login?next=/keys" className="btn btn-brand">
              {tr('Masuk ke Console', 'Sign In')}
            </Link>
          }
        />
      ) : keysQuery.isLoading ? (
        <div className="panel panel-body mono muted">{tr('Memuat API key...', 'Loading API keys...')}</div>
      ) : keys.length === 0 ? (
        <EmptyState
          icon={<KeyRound size={24} />}
          title={tr('Belum ada API key', 'No API keys yet')}
          description={tr(
            'Buat API key pertama Anda untuk mulai memanggil endpoint /v1/chat/completions.',
            'Create your first API key to start calling /v1/chat/completions.',
          )}
          action={
            <button type="button" className="btn btn-brand" onClick={() => setCreateOpen(true)}>
              <Plus size={14} />
              <span>{tr('Buat Key Pertama', 'Create First Key')}</span>
            </button>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{tr('Nama', 'Name')}</th>
                <th>Key</th>
                <th className="num">{tr('Limit / Pakai', 'Limit / Used')}</th>
                <th>{tr('Kedaluwarsa', 'Expires')}</th>
                <th>Status</th>
                <th className="num">{tr('Aksi', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => {
                const isExpired = Boolean(k.expires_at && new Date(k.expires_at).getTime() <= Date.now())
                const masked = k.masked_key || k.key_prefix || (k.prefix ? `${k.prefix}••••` : k.last4 ? `sk-sh-••••${k.last4}` : 'sk-sh-••••')
                return (
                  <tr key={k.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{k.name}</div>
                      {k.rpm_limit ? (
                        <div className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
                          {k.rpm_limit} RPM
                        </div>
                      ) : null}
                    </td>
                    <td className="mono" style={{ fontSize: 'var(--fs-micro)', color: 'var(--text-weak)' }}>
                      {masked}
                    </td>
                    <td className="num">
                      {k.credit_limit_nano != null ? formatNano(k.credit_limit_nano, currency, idrRate) : tr('Tak terbatas', 'Unlimited')}
                      <div className="faint" style={{ fontSize: 'var(--fs-2xs)' }}>
                        {tr('Pakai:', 'Used:')} {formatNano(k.used_nano ?? 0, currency, idrRate)}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 'var(--fs-micro)' }}>
                      {k.expires_at ? formatDate(k.expires_at, lang) : '—'}
                    </td>
                    <td>
                      {k.revoked ? (
                        <span className="badge badge-err">Revoked</span>
                      ) : isExpired ? (
                        <span className="badge badge-warn">Expired</span>
                      ) : (
                        <span className="badge badge-ok">{tr('Aktif', 'Active')}</span>
                      )}
                    </td>
                    <td className="num">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm btn-icon"
                          title={tr('Regenerate key', 'Rotate key')}
                          onClick={() => regenKey.mutate(k.id)}
                          disabled={k.revoked || regenKey.isPending}
                        >
                          <RefreshCw size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm btn-icon"
                          title={tr('Hapus key', 'Revoke key')}
                          onClick={() => {
                            if (window.confirm(tr(`Hapus API key "${k.name}"?`, `Revoke API key "${k.name}"?`))) {
                              deleteKey.mutate(k.id)
                            }
                          }}
                          disabled={deleteKey.isPending}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={createOpen}
        title={newKeySecret ? tr('Simpan API Key Sekarang', 'Save Your API Key Now') : tr('Buat API Key Baru', 'Create New API Key')}
        onClose={closeModal}
        footer={
          newKeySecret ? (
            <button type="button" className="btn btn-primary" onClick={closeModal}>
              {tr('Selesai', 'Done')}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={closeModal}>
                {tr('Batal', 'Cancel')}
              </button>
              <button
                type="submit"
                form="create-key-form"
                className="btn btn-brand"
                disabled={createKey.isPending || !name.trim()}
              >
                {createKey.isPending ? tr('Membuat...', 'Creating...') : tr('Buat Key', 'Create Key')}
              </button>
            </>
          )
        }
      >
        {newKeySecret ? (
          <div className="stack-md">
            <div className="alert alert-warn">
              {tr(
                'Salin key ini sekarang. Demi keamanan, secret penuh hanya ditampilkan satu kali.',
                'Copy this key now. For security, the full secret is shown only once.',
              )}
            </div>
            <CopyBar prefix="KEY" value={newKeySecret} dark />
          </div>
        ) : (
          <form id="create-key-form" onSubmit={onSubmit} className="stack-md">
            <div className="field">
              <label className="field-label" htmlFor="key-name">
                {tr('Nama Key', 'Key Name')}
              </label>
              <input
                id="key-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="prod-backend / opencode-laptop"
                required
              />
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="key-limit">
                  {tr(`Limit Kredit (${currency.toUpperCase()})`, `Credit Limit (${currency.toUpperCase()})`)}
                </label>
                <input
                  id="key-limit"
                  type="number"
                  min="0"
                  step="any"
                  className="input input-mono"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  placeholder={tr('Kosong = tanpa batas', 'Blank = unlimited')}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="key-period">
                  {tr('Periode Budget', 'Budget Period')}
                </label>
                <select id="key-period" className="select" value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <option value="none">{tr('Total (tanpa reset)', 'Lifetime')}</option>
                  <option value="daily">{tr('Harian', 'Daily')}</option>
                  <option value="monthly">{tr('Bulanan', 'Monthly')}</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label className="field-label" htmlFor="key-exp">
                  {tr('Kedaluwarsa', 'Expiry')}
                </label>
                <select id="key-exp" className="select" value={expiry} onChange={(e) => setExpiry(e.target.value)}>
                  <option value="never">{tr('Tidak pernah', 'Never')}</option>
                  <option value="7">7 {tr('hari', 'days')}</option>
                  <option value="30">30 {tr('hari', 'days')}</option>
                  <option value="90">90 {tr('hari', 'days')}</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="key-rpm">
                  RPM Limit
                </label>
                <input
                  id="key-rpm"
                  type="number"
                  min="1"
                  className="input input-mono"
                  value={rpm}
                  onChange={(e) => setRpm(e.target.value)}
                  placeholder="—"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="key-par">
                  Max Parallel
                </label>
                <input
                  id="key-par"
                  type="number"
                  min="1"
                  className="input input-mono"
                  value={parallel}
                  onChange={(e) => setParallel(e.target.value)}
                  placeholder="—"
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="key-ips">
                {tr('IP Allowlist (opsional)', 'IP Allowlist (optional)')}
              </label>
              <textarea
                id="key-ips"
                className="textarea input-mono"
                style={{ minHeight: '4rem' }}
                value={ips}
                onChange={(e) => setIps(e.target.value)}
                placeholder="103.x.x.x, 192.168.1.0/24"
              />
            </div>

            <label className="switch">
              <input
                type="checkbox"
                checked={redact}
                onChange={(e) => setRedact(e.target.checked)}
                className="sr-only"
              />
              <span className="switch-track" />
              <span>{tr('Aktifkan redaksi secret otomatis di prompt', 'Redact secrets from prompts automatically')}</span>
            </label>
          </form>
        )}
      </Modal>
    </div>
  )
}
