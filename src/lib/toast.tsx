import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

type ToastTone = 'info' | 'ok' | 'err'

interface ToastItem {
  id: number
  title: string
  detail?: string
  tone: ToastTone
}

interface ToastContextValue {
  push: (title: string, tone?: ToastTone, detail?: string) => void
  ok: (title: string, detail?: string) => void
  err: (title: string, detail?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)
let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (title: string, tone: ToastTone = 'info', detail?: string) => {
      const id = nextId++
      setItems((prev) => [...prev.slice(-3), { id, title, detail, tone }])
      window.setTimeout(() => dismiss(id), 4200)
    },
    [dismiss],
  )

  const ok = useCallback((title: string, detail?: string) => push(title, 'ok', detail), [push])
  const err = useCallback((title: string, detail?: string) => push(title, 'err', detail), [push])

  return (
    <ToastContext.Provider value={{ push, ok, err }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`toast ${t.tone === 'ok' ? 'toast--ok' : t.tone === 'err' ? 'toast--err' : ''}`}
          >
            <div>
              <div>{t.title}</div>
              {t.detail && <div style={{ opacity: 0.72, marginTop: 2 }}>{t.detail}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Tutup notifikasi"
              style={{ color: 'inherit', opacity: 0.65, flexShrink: 0 }}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
