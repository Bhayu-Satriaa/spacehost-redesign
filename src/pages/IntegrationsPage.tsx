import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ExternalLink, Search, X } from 'lucide-react'
import { INTEGRATIONS, type IntegrationDef } from '../data/integrations'
import { API_BASE_URL } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { CodeTabs } from '../components/CodeTabs'
import { CopyBar } from '../components/CopyBar'
import { Modal } from '../components/Modal'

const CATEGORIES = ['Semua', 'CLI Agent', 'IDE & Editor', 'Automation & UI'] as const
type Category = (typeof CATEGORIES)[number]

function AppCard({
  item,
  onSelect,
  featured = false,
}: {
  item: IntegrationDef
  onSelect: (item: IntegrationDef) => void
  featured?: boolean
}) {
  const { tr } = useI18n()
  return (
    <button
      type="button"
      className={`app-dir-card ${featured ? 'app-dir-card--featured' : ''}`}
      onClick={() => onSelect(item)}
    >
      <div className="app-dir-card-top">
        {item.image ? (
          <img src={item.image} alt={item.name} className="app-dir-logo" />
        ) : (
          <span className="app-dir-mono">{item.monoCode}</span>
        )}
        <div className="app-dir-badges">
          {item.popular && <span className="badge badge-brand">{tr('Populer', 'Popular')}</span>}
          <span className="badge">{item.category}</span>
        </div>
      </div>

      <div className="app-dir-body">
        <h3 className="app-dir-name">{item.name}</h3>
        <p className="app-dir-desc">{item.tagline}</p>
      </div>

      <div className="app-dir-foot">
        <span className="app-dir-file mono">{item.configFile || item.protocol || 'OpenAI API'}</span>
        <span className="app-dir-cta mono">
          {tr('Panduan', 'Guide')} <ArrowRight size={12} />
        </span>
      </div>
    </button>
  )
}

export function IntegrationsPage() {
  const { tr } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const searchRef = useRef<HTMLInputElement>(null)

  const initialCat = (searchParams.get('category') as Category) || 'Semua'
  const [cat, setCat] = useState<Category>(
    CATEGORIES.includes(initialCat) ? initialCat : 'Semua',
  )
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [activeId, setActiveId] = useState<string | null>(
    searchParams.get('app') || (location.hash ? location.hash.slice(1) : null),
  )

  // Support `/` shortcut to jump to search bar (OpenRouter / OpenCode style)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        !activeId
      ) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId])

  // Open deep-linked hash (e.g. /integrations#aider)
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1)
      if (INTEGRATIONS.some((i) => i.id === id)) setActiveId(id)
    }
  }, [location.hash])

  const counts = useMemo(() => {
    const m: Record<string, number> = { Semua: INTEGRATIONS.length }
    for (const i of INTEGRATIONS) m[i.category] = (m[i.category] ?? 0) + 1
    return m
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return INTEGRATIONS.filter((i) => {
      if (cat !== 'Semua' && i.category !== cat) return false
      if (!q) return true
      return (
        i.name.toLowerCase().includes(q) ||
        i.tagline.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.configFile ?? '').toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q)
      )
    })
  }, [cat, query])

  const popularItems = useMemo(() => INTEGRATIONS.filter((i) => i.popular), [])

  const activeItem = activeId ? INTEGRATIONS.find((i) => i.id === activeId) ?? null : null
  const activeIdx = activeItem ? filtered.findIndex((i) => i.id === activeItem.id) : -1
  const prevItem = activeIdx > 0 ? filtered[activeIdx - 1] : null
  const nextItem = activeIdx >= 0 && activeIdx < filtered.length - 1 ? filtered[activeIdx + 1] : null

  const openApp = (item: IntegrationDef) => {
    setActiveId(item.id)
    const next = new URLSearchParams(searchParams)
    next.set('app', item.id)
    setSearchParams(next, { replace: true })
  }

  const closeApp = () => {
    setActiveId(null)
    const next = new URLSearchParams(searchParams)
    next.delete('app')
    setSearchParams(next, { replace: true })
  }

  const selectCategory = (c: Category) => {
    setCat(c)
    const next = new URLSearchParams(searchParams)
    if (c === 'Semua') next.delete('category')
    else next.set('category', c)
    setSearchParams(next, { replace: true })
  }

  const showPopularSection = cat === 'Semua' && query.trim() === ''
  const popularIds = useMemo(() => new Set(popularItems.map((i) => i.id)), [popularItems])
  const remainingGrouped = useMemo(() => {
    const source = showPopularSection ? filtered.filter((i) => !popularIds.has(i.id)) : filtered
    const groups: Array<{ category: IntegrationDef['category']; items: IntegrationDef[] }> = []
    for (const c of ['CLI Agent', 'IDE & Editor', 'Automation & UI'] as const) {
      const items = source.filter((i) => i.category === c)
      if (items.length > 0) groups.push({ category: c, items })
    }
    return groups
  }, [filtered, showPopularSection, popularIds])

  return (
    <div className="stack-xl">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">APPS & AGENTS // DIRECTORY</div>
          <h1 className="page-title">{tr('Integrasi Tool & Agent', 'Apps & Integrations')}</h1>
          <p className="page-desc">
            {tr(
              'Pilih tool favorit Anda untuk melihat panduan konfigurasi singkat dan snippet siap salin.',
              'Pick your favorite tool to open a focused setup guide with copy-paste configuration.',
            )}
          </p>
        </div>
      </div>

      {/* Discovery Toolbar: Search + Category Tabs (OpenRouter /apps rhythm) */}
      <div className="app-dir-toolbar">
        <div className="input-wrap" style={{ flex: '1 1 18rem', maxWidth: '28rem' }}>
          <input
            ref={searchRef}
            className="input input-mono"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Cari OpenCode, Cursor, n8n... (tekan /)', 'Search OpenCode, Cursor, n8n... (press /)')}
          />
          {query ? (
            <button
              type="button"
              className="input-adorn"
              onClick={() => setQuery('')}
              aria-label={tr('Hapus pencarian', 'Clear search')}
            >
              <X size={14} />
            </button>
          ) : (
            <span className="input-adorn" style={{ pointerEvents: 'none' }}>
              <Search size={14} />
            </span>
          )}
        </div>

        <div className="chip-row" role="tablist" aria-label={tr('Kategori integrasi', 'Integration categories')}>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              className={`chip ${cat === c ? 'active' : ''}`}
              onClick={() => selectCategory(c)}
            >
              <span>{c === 'Semua' ? tr('Semua', 'All') : c}</span>
              <span style={{ opacity: 0.65 }}>{counts[c] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Popular Picks Row */}
      {showPopularSection && (
        <section className="stack-sm">
          <div className="row-between">
            <h2 className="app-dir-section-title">{tr('Paling Populer', 'Most Popular')}</h2>
            <span className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
              {tr('Klik kartu untuk buka panduan setup', 'Click any card to open setup guide')}
            </span>
          </div>
          <div className="app-dir-grid">
            {popularItems.map((item) => (
              <AppCard key={item.id} item={item} onSelect={openApp} featured />
            ))}
          </div>
        </section>
      )}

      {/* Categorized Sections (OpenRouter /apps style) */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>{tr('Integrasi tidak ditemukan', 'No integrations found')}</h3>
          <p>{tr(`Tidak ada hasil untuk "${query}". Coba kata kunci lain.`, `No matches for "${query}". Try another keyword.`)}</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('')
              selectCategory('Semua')
            }}
          >
            {tr('Reset Filter', 'Reset Filters')}
          </button>
        </div>
      ) : (
        remainingGrouped.map((group) => (
          <section key={group.category} className="stack-sm">
            <div className="row-between">
              <h2 className="app-dir-section-title">
                {showPopularSection ? `${group.category} · ${tr('Lainnya', 'More')}` : group.category}
              </h2>
              <span className="mono faint" style={{ fontSize: 'var(--fs-2xs)' }}>
                {group.items.length} {tr('integrasi', group.items.length === 1 ? 'app' : 'apps')}
              </span>
            </div>
            <div className="app-dir-grid">
              {group.items.map((item) => (
                <AppCard key={item.id} item={item} onSelect={openApp} />
              ))}
            </div>
          </section>
        ))
      )}

      {/* Universal Endpoint Footer Card */}
      <section className="panel panel-body stack-sm">
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 'var(--fs-ui)' }}>
              {tr('Pakai tool lain yang tidak ada di daftar?', 'Using another OpenAI-compatible tool?')}
            </h2>
            <p className="muted" style={{ fontSize: 'var(--fs-meta)', marginTop: 2 }}>
              {tr(
                'Cukup pilih provider OpenAI-compatible lalu tempel Base URL SpaceHost dan API key Anda.',
                'Choose any OpenAI-compatible provider option and paste the SpaceHost Base URL plus your API key.',
              )}
            </p>
          </div>
        </div>
        <CopyBar prefix="BASE URL" value={API_BASE_URL} />
      </section>

      {/* Focused Setup Guide Modal with Prev/Next navigation */}
      <Modal
        open={Boolean(activeItem)}
        large
        title={activeItem ? `${activeItem.name} — ${tr('Panduan Setup', 'Setup Guide')}` : ''}
        onClose={closeApp}
        footer={
          <div className="row-between" style={{ width: '100%' }}>
            <div className="row" style={{ gap: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!prevItem}
                onClick={() => prevItem && openApp(prevItem)}
              >
                <ArrowLeft size={13} />
                <span>{prevItem ? prevItem.name : tr('Sebelumnya', 'Prev')}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!nextItem}
                onClick={() => nextItem && openApp(nextItem)}
              >
                <span>{nextItem ? nextItem.name : tr('Berikutnya', 'Next')}</span>
                <ArrowRight size={13} />
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={closeApp}>
              {tr('Selesai', 'Done')}
            </button>
          </div>
        }
      >
        {activeItem && (
          <div className="stack-md">
            <div className="row-between">
              <div className="row" style={{ gap: '0.75rem' }}>
                {activeItem.image ? (
                  <img src={activeItem.image} alt={activeItem.name} className="app-dir-logo" />
                ) : (
                  <span className="app-dir-mono">{activeItem.monoCode}</span>
                )}
                <div>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <span className="badge badge-brand">{activeItem.category}</span>
                    {activeItem.protocol && <span className="badge">{activeItem.protocol}</span>}
                  </div>
                  <p className="muted" style={{ fontSize: 'var(--fs-meta)', marginTop: 4 }}>
                    {activeItem.tagline}
                  </p>
                </div>
              </div>
              {activeItem.docsUrl && (
                <a
                  href={activeItem.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <span>Docs</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>

            <div className="stack-xs">
              <div className="mono faint" style={{ fontSize: 'var(--fs-2xs)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                {tr('Langkah Setup', 'Setup Steps')}
              </div>
              <ol className="app-guide-steps">
                {activeItem.steps.map((step, i) => (
                  <li key={i}>
                    <span className="app-guide-num">[{i + 1}]</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <CodeTabs
              title={activeItem.configFile || activeItem.id}
              tabs={[{ id: activeItem.id, label: 'config', code: activeItem.snippet }]}
            />

            <CopyBar prefix="BASE URL" value={API_BASE_URL} />
          </div>
        )}
      </Modal>
    </div>
  )
}
