import { useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Globe, LogOut, Menu, Moon, Sun, X } from 'lucide-react'
import { apiFetch, apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import type { Announcement } from '../lib/types'
import { BrandLogo } from './Brand'

interface NavItem {
  to: string
  label: string
  marker: string
  external?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

export function AppShell({
  children,
  flush = false,
  publicMode = false,
}: {
  children: ReactNode
  flush?: boolean
  publicMode?: boolean
}) {
  const { user, isAuthenticated, logout } = useAuth()
  const { resolved, toggle } = useTheme()
  const { lang, toggleLang, tr } = useI18n()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const announcements = useQuery({
    queryKey: ['announcements'],
    queryFn: () => apiFetch<Announcement[]>('/me/announcements'),
    enabled: isAuthenticated,
    staleTime: 300_000,
  })

  const dismissAnnouncement = useMutation({
    mutationFn: (id: string) => apiPost(`/me/announcements/${id}/dismiss`, {}),
    onSuccess: (_d, id) => {
      qc.setQueryData<Announcement[]>(['announcements'], (prev) => prev?.filter((a) => a.id !== id) ?? [])
    },
  })

  const publicGroups: NavGroup[] = [
    {
      label: tr('Navigasi', 'Navigation'),
      items: [
        { to: '/', marker: '0', label: tr('Beranda', 'Home') },
        { to: '/models', marker: '1', label: 'Models' },
        { to: '/integrations', marker: '2', label: tr('Integrasi', 'Integrations') },
        { to: '/quickstart', marker: '3', label: 'Quickstart' },
        { to: '/docs', marker: '4', label: 'API Docs' },
      ],
    },
    {
      label: tr('Console', 'Console'),
      items: [
        { to: '/playground', marker: '5', label: 'Playground' },
        { to: '/overview', marker: '6', label: 'Overview' },
        { to: '/login', marker: '→', label: tr('Masuk', 'Sign In') },
        { to: '/register', marker: '+', label: tr('Daftar', 'Sign Up') },
      ],
    },
  ]

  const consoleGroups: NavGroup[] = [
    {
      label: tr('Utama', 'Home'),
      items: [
        { to: '/overview', marker: '0', label: 'Overview' },
        { to: '/quickstart', marker: '1', label: 'Quickstart' },
        { to: '/playground', marker: '2', label: 'Playground' },
      ],
    },
    {
      label: 'Build',
      items: [
        { to: '/models', marker: '3', label: 'Models' },
        { to: '/keys', marker: '4', label: 'API Keys' },
        { to: '/integrations', marker: '5', label: tr('Integrasi', 'Integrations') },
        { to: '/docs', marker: '6', label: 'API Docs' },
      ],
    },
    {
      label: tr('Penggunaan', 'Usage'),
      items: [
        { to: '/usage', marker: '7', label: 'Usage' },
        { to: '/billing', marker: '8', label: tr('Kredit & Billing', 'Credits') },
        { to: '/packages', marker: '9', label: tr('Paket', 'Packages') },
        { to: '/free-tokens', marker: 'F', label: tr('Token Gratis', 'Free Tokens') },
      ],
    },
    {
      label: tr('Lainnya', 'More'),
      items: [
        { to: '/affiliate', marker: 'A', label: tr('Afiliasi', 'Affiliate') },
        { to: '/settings', marker: 'S', label: tr('Pengaturan', 'Settings') },
        { to: '/support', marker: '?', label: 'Support' },
      ],
    },
  ]

  const groups = !isAuthenticated && publicMode ? publicGroups : isAuthenticated ? consoleGroups : publicGroups

  const handleLogout = async () => {
    await logout()
    setDrawerOpen(false)
    navigate('/')
  }

  const renderNav = (onSelect?: () => void) => (
    <>
      {groups.map((group) => (
        <div key={group.label} className="sidebar-group">
          <div className="sidebar-group-label">{group.label}</div>
          <nav className="index-nav" aria-label={group.label}>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `index-nav-link ${isActive ? 'active' : ''}`}
                onClick={onSelect}
              >
                <span className="index-marker">[{item.marker}]</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      ))}
    </>
  )

  const renderFooterControls = () => (
    <div className="sidebar-footer">
      {isAuthenticated && user ? (
        <div className="sidebar-user">
          <span className="sidebar-user-name">{user.name || tr('Developer', 'Developer')}</span>
          <span className="sidebar-user-email">{user.email}</span>
        </div>
      ) : (
        <Link to="/login" className="btn btn-brand btn-sm btn-full" onClick={() => setDrawerOpen(false)}>
          {tr('Masuk ke Console', 'Open Console')}
        </Link>
      )}
      <div className="sidebar-controls">
        <button
          type="button"
          className="sidebar-ctrl-btn"
          onClick={toggle}
          title={tr('Ganti tema', 'Toggle theme')}
          style={{ flex: 1 }}
        >
          {resolved === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
          <span>{resolved === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
        <button
          type="button"
          className="sidebar-ctrl-btn"
          onClick={toggleLang}
          title={tr('Ganti bahasa', 'Switch language')}
        >
          <Globe size={12} />
          <span>{lang.toUpperCase()}</span>
        </button>
        {isAuthenticated && (
          <button
            type="button"
            className="sidebar-ctrl-btn"
            onClick={handleLogout}
            title={tr('Keluar', 'Sign out')}
            aria-label={tr('Keluar', 'Sign out')}
          >
            <LogOut size={12} />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      <a href="#main-content" className="skip-link">
        {tr('Lompat ke konten', 'Skip to content')}
      </a>

      {/* Mobile Header */}
      <header className="mobile-topbar">
        <Link to={isAuthenticated ? '/overview' : '/'} style={{ display: 'flex', alignItems: 'center' }}>
          <BrandLogo height={22} />
        </Link>
        <div className="row" style={{ gap: '0.35rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-icon"
            onClick={toggle}
            aria-label={tr('Ganti tema', 'Toggle theme')}
          >
            {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-icon"
            onClick={() => setDrawerOpen(true)}
            aria-label={tr('Buka menu navigasi', 'Open navigation menu')}
          >
            <Menu size={16} />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`mobile-drawer-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`mobile-drawer ${drawerOpen ? 'open' : ''}`} aria-label={tr('Menu seluler', 'Mobile menu')}>
        <div className="row-between" style={{ marginBottom: '1.25rem' }}>
          <Link to={isAuthenticated ? '/overview' : '/'} onClick={() => setDrawerOpen(false)}>
            <BrandLogo height={22} />
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-icon"
            onClick={() => setDrawerOpen(false)}
            aria-label={tr('Tutup menu', 'Close menu')}
          >
            <X size={16} />
          </button>
        </div>
        {renderNav(() => setDrawerOpen(false))}
        {renderFooterControls()}
      </aside>

      {/* Desktop 5-col inspired grid shell */}
      <div className="app-shell">
        <aside className="app-sidebar" aria-label={tr('Navigasi utama', 'Primary navigation')}>
          <Link to={isAuthenticated ? '/overview' : '/'} className="sidebar-brand">
            <BrandLogo height={24} />
          </Link>
          {renderNav()}
          {renderFooterControls()}
        </aside>

        <div className="app-main">
          {announcements.data && announcements.data.length > 0 ? (
            announcements.data.map((a) => (
              <div key={a.id} className="announce-strip">
                <div className="announce-strip-inner">
                  <span className="announce-badge">{a.severity === 'critical' ? 'PENTING' : 'INFO'}</span>
                  <span>
                    <strong>{a.title}</strong> — {a.body}
                  </span>
                </div>
                {a.dismissible && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    onClick={() => dismissAnnouncement.mutate(a.id)}
                    aria-label={tr('Tutup pengumuman', 'Dismiss announcement')}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            ))
          ) : (
            !isAuthenticated && (
              <div className="announce-strip">
                <div className="announce-strip-inner">
                  <span className="announce-badge">LIVE</span>
                  <span>
                    {tr(
                      '55+ model AI aktif di ai.spacehost.co.id/v1 — kompatibel OpenAI SDK, tersedia model gratis.',
                      '55+ AI models live at ai.spacehost.co.id/v1 — OpenAI SDK compatible with free tier models.',
                    )}
                  </span>
                </div>
                <Link to="/models" className="text-link" style={{ fontSize: 'var(--fs-2xs)', whiteSpace: 'nowrap' }}>
                  {tr('Lihat model →', 'View models →')}
                </Link>
              </div>
            )
          )}

          <main id="main-content" className={`app-content ${flush ? 'app-content--flush' : ''} fade-in`}>
            {children}
          </main>

          <footer className="site-footer">
            <div>
              <span>© {new Date().getFullYear()} SpaceHost · PT. Space Network Mediatama</span>
            </div>
            <div className="footer-links">
              <Link to="/models">Models</Link>
              <Link to="/docs">API Docs</Link>
              <Link to="/integrations">{tr('Integrasi', 'Integrations')}</Link>
              <Link to="/support">Support</Link>
              <a href="https://spacehost.co.id/privacy" target="_blank" rel="noreferrer">
                {tr('Privasi', 'Privacy')}
              </a>
            </div>
          </footer>
        </div>
      </div>
    </>
  )
}
