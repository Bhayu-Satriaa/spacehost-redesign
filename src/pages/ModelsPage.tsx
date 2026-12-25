import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, Copy, Play, Search } from 'lucide-react'
import { apiFetch, fetchPublicModels } from '../lib/api'
import { formatContext, formatPerMillion } from '../lib/format'
import { useI18n } from '../lib/i18n'
import type { BillingConfig, PublicModel } from '../lib/types'

export function ModelsPage() {
  const { tr } = useI18n()
  const [params] = useSearchParams()
  const searchRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [provider, setProvider] = useState<string>(params.get('provider') || 'all')
  const [freeOnly, setFreeOnly] = useState(false)
  const [reasoningOnly, setReasoningOnly] = useState(false)
  const [visionOnly, setVisionOnly] = useState(false)
  const [currency, setCurrency] = useState<'usd' | 'idr'>('usd')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const billingCfg = useQuery({
    queryKey: ['billing-config'],
    queryFn: () => apiFetch<BillingConfig>('/billing/config'),
    staleTime: 60_000,
  })

  const modelsQuery = useQuery({
    queryKey: ['public-models'],
    queryFn: fetchPublicModels,
    staleTime: 180_000,
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const idrRate = billingCfg.data?.idr_per_usd || 18400
  const models: PublicModel[] = modelsQuery.data ?? []

  const providers = useMemo(() => {
    const counts = new Map<string, number>()
    for (const m of models) {
      const p = (m.owned_by || m.provider || 'other').toLowerCase()
      counts.set(p, (counts.get(p) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [models])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((m) => {
      const p = (m.owned_by || m.provider || 'other').toLowerCase()
      if (provider !== 'all' && p !== provider) return false
      const isFree =
        m.is_free ||
        (m.pricing && Number(m.pricing.prompt ?? 0) === 0 && Number(m.pricing.completion ?? 0) === 0)
      if (freeOnly && !isFree) return false
      if (reasoningOnly && !m.supports_reasoning) return false
      if (visionOnly && !m.supports_vision) return false
      if (q) {
        const hay = `${m.id} ${m.name ?? ''} ${p} ${m.description ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [models, provider, freeOnly, reasoningOnly, visionOnly, query])

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500)
    } catch {
      // ignore
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">CATALOG // MODELS</div>
          <h1 className="page-title">{tr('Model & Harga', 'Models & Pricing')}</h1>
          <p className="page-desc">
            {tr(
              'Katalog live langsung dari ai.spacehost.co.id/v1/models. Harga ditampilkan per 1 juta token.',
              'Live catalog fetched from ai.spacehost.co.id/v1/models. Prices shown per 1M tokens.',
            )}
          </p>
        </div>
        <div className="page-actions">
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${currency === 'usd' ? 'active' : ''}`}
              onClick={() => setCurrency('usd')}
            >
              USD
            </button>
            <button
              type="button"
              className={`chip ${currency === 'idr' ? 'active' : ''}`}
              onClick={() => setCurrency('idr')}
            >
              IDR
            </button>
          </div>
        </div>
      </div>

      {/* Search & filters */}
      <div className="stack-sm">
        <div className="row-between">
          <div className="input-wrap" style={{ flex: '1 1 18rem', maxWidth: '28rem' }}>
            <input
              ref={searchRef}
              className="input input-mono"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Cari model ID atau provider... (tekan /)', 'Search model ID or provider... (press /)')}
            />
            <span className="input-adorn" style={{ pointerEvents: 'none' }}>
              <Search size={14} />
            </span>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className={`chip ${freeOnly ? 'active' : ''}`}
              onClick={() => setFreeOnly((v) => !v)}
            >
              {tr('Gratis saja', 'Free only')}
            </button>
            <button
              type="button"
              className={`chip ${reasoningOnly ? 'active' : ''}`}
              onClick={() => setReasoningOnly((v) => !v)}
            >
              Reasoning
            </button>
            <button
              type="button"
              className={`chip ${visionOnly ? 'active' : ''}`}
              onClick={() => setVisionOnly((v) => !v)}
            >
              Vision
            </button>
          </div>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className={`chip ${provider === 'all' ? 'active' : ''}`}
            onClick={() => setProvider('all')}
          >
            {tr('Semua', 'All')} ({models.length})
          </button>
          {providers.map(([name, count]) => (
            <button
              key={name}
              type="button"
              className={`chip ${provider === name ? 'active' : ''}`}
              onClick={() => setProvider(name)}
            >
              {name} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Data table */}
      {modelsQuery.isLoading ? (
        <div className="panel panel-body mono muted">{tr('Memuat katalog model live...', 'Loading live model catalog...')}</div>
      ) : modelsQuery.isError ? (
        <div className="alert alert-err">
          {tr('Gagal memuat katalog model:', 'Failed to load model catalog:')}{' '}
          {modelsQuery.error instanceof Error ? modelsQuery.error.message : 'Unknown error'}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Model ID</th>
                <th>Provider</th>
                <th className="num">Context</th>
                <th className="num">Input / 1M</th>
                <th className="num">Output / 1M</th>
                <th>{tr('Kapabilitas', 'Capabilities')}</th>
                <th className="num">{tr('Aksi', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-weak)' }}>
                    {tr('Tidak ada model yang cocok dengan filter Anda.', 'No models match your filters.')}
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const p = (m.owned_by || m.provider || '—').toLowerCase()
                  const promptPrice = m.pricing?.prompt ?? (m.prompt_price_nano ? m.prompt_price_nano / 1e9 : 0)
                  const compPrice = m.pricing?.completion ?? (m.completion_price_nano ? m.completion_price_nano / 1e9 : 0)
                  const isFree = m.is_free || (Number(promptPrice) === 0 && Number(compPrice) === 0)
                  return (
                    <tr key={m.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => copyId(m.id)}
                          className="mono"
                          title={tr('Klik untuk salin Model ID', 'Click to copy Model ID')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontWeight: 600,
                            fontSize: 'var(--fs-micro)',
                            color: 'var(--text-strong)',
                          }}
                        >
                          <span>{m.id}</span>
                          {copiedId === m.id ? (
                            <Check size={12} style={{ color: 'var(--status-ok)' }} />
                          ) : (
                            <Copy size={11} style={{ opacity: 0.4 }} />
                          )}
                        </button>
                      </td>
                      <td>
                        <span className="badge">{p}</span>
                      </td>
                      <td className="num">{formatContext(m.context_length)}</td>
                      <td className="num">
                        {isFree ? (
                          <span className="badge badge-ok">GRATIS</span>
                        ) : (
                          formatPerMillion(promptPrice, currency, idrRate)
                        )}
                      </td>
                      <td className="num">
                        {isFree ? (
                          <span className="badge badge-ok">GRATIS</span>
                        ) : (
                          formatPerMillion(compPrice, currency, idrRate)
                        )}
                      </td>
                      <td>
                        <div className="row" style={{ gap: '0.25rem' }}>
                          {m.supports_reasoning && <span className="badge badge-brand">reasoning</span>}
                          {m.supports_vision && <span className="badge">vision</span>}
                          {m.zdr && <span className="badge">zdr</span>}
                        </div>
                      </td>
                      <td className="num">
                        <Link
                          to={`/playground?model=${encodeURIComponent(m.id)}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Play size={11} />
                          <span>{tr('Uji', 'Try')}</span>
                        </Link>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="mono muted" style={{ fontSize: 'var(--fs-2xs)' }}>
        {tr(
          `Menampilkan ${filtered.length} dari ${models.length} model · Kurs konversi: 1 USD = Rp${new Intl.NumberFormat('id-ID').format(idrRate)}`,
          `Showing ${filtered.length} of ${models.length} models · Reference rate: 1 USD = Rp${new Intl.NumberFormat('id-ID').format(idrRate)}`,
        )}
      </div>
    </div>
  )
}
