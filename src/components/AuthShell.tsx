import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Globe, Moon, Sun } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import { BrandLogo } from './Brand'

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const { resolved, toggle } = useTheme()
  const { lang, toggleLang, tr } = useI18n()

  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <Link to="/" style={{ display: 'flex', alignItems: 'center' }}>
          <BrandLogo height={24} />
        </Link>
        <div className="row" style={{ gap: '0.4rem' }}>
          <Link to="/models" className="btn btn-ghost btn-sm">
            Models
          </Link>
          <Link to="/docs" className="btn btn-ghost btn-sm">
            Docs
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleLang}
            aria-label={tr('Ganti bahasa', 'Switch language')}
          >
            <Globe size={13} />
            <span>{lang.toUpperCase()}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-icon"
            onClick={toggle}
            aria-label={tr('Ganti tema', 'Toggle theme')}
          >
            {resolved === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <main className="auth-center fade-in">
        <div className="auth-frame">
          <div className="auth-frame-head">
            <div className="page-eyebrow">SPACEHOST // CONSOLE</div>
            <h1 style={{ fontSize: '1.35rem', lineHeight: 1.25 }}>{title}</h1>
            {subtitle && (
              <p style={{ marginTop: '0.4rem', fontSize: 'var(--fs-meta)', color: 'var(--text-weak)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <div className="auth-frame-body">{children}</div>
          {footer && (
            <div
              style={{
                padding: '0.9rem 1.5rem',
                borderTop: '1px solid var(--border)',
                background: 'var(--bg-weak)',
                fontSize: 'var(--fs-micro)',
                textAlign: 'center',
                color: 'var(--text-weak)',
              }}
            >
              {footer}
            </div>
          )}
        </div>
      </main>

      <footer className="site-footer" style={{ paddingBlock: '1rem' }}>
        <span>SpaceHost AI Gateway · ai.spacehost.co.id/v1</span>
        <div className="footer-links">
          <Link to="/">Beranda</Link>
          <Link to="/docs">API Docs</Link>
          <a href="https://spacehost.co.id/privacy" target="_blank" rel="noreferrer">
            Privasi
          </a>
        </div>
      </footer>
    </div>
  )
}
