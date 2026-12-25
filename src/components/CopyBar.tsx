import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useI18n } from '../lib/i18n'

interface CopyBarProps {
  value: string
  prefix?: string
  dark?: boolean
  label?: string
}

export function CopyBar({ value, prefix = '$', dark = false, label }: CopyBarProps) {
  const { tr } = useI18n()
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard fallback
    }
  }

  return (
    <div className={`copy-bar ${dark ? 'copy-bar--dark' : ''}`}>
      {prefix && <span className="copy-bar-prefix">{prefix}</span>}
      <code className="copy-bar-value" title={value}>
        {value}
      </code>
      <button
        type="button"
        className="copy-bar-btn"
        onClick={handleCopy}
        aria-label={label || tr('Salin', 'Copy')}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? tr('Disalin', 'Copied') : tr('Salin', 'Copy')}</span>
      </button>
    </div>
  )
}
