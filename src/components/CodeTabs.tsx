import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useI18n } from '../lib/i18n'

export interface CodeTab {
  id: string
  label: string
  code: string
}

export function CodeTabs({ tabs, title }: { tabs: CodeTab[]; title?: string }) {
  const { tr } = useI18n()
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? '')
  const [copied, setCopied] = useState(false)

  const current = tabs.find((t) => t.id === activeId) ?? tabs[0]
  if (!current) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div className="console-band">
      <div className="console-band-head">
        <div className="console-tabs" role="tablist">
          {title && (
            <span style={{ marginRight: '0.5rem', color: 'var(--console-text-faint)' }}>{title}</span>
          )}
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === current.id}
              className={`console-tab ${tab.id === current.id ? 'active' : ''}`}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="console-tab"
          onClick={copy}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? tr('Disalin', 'Copied') : tr('Salin', 'Copy')}</span>
        </button>
      </div>
      <pre className="console-pre">
        <code>{current.code}</code>
      </pre>
    </div>
  )
}
