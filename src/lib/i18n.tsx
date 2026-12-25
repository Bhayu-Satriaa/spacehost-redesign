import { createContext, useContext, useState, type ReactNode } from 'react'

export type Lang = 'id' | 'en'

interface I18nContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  toggleLang: () => void
  tr: (idText: string, enText: string) => string
}

const STORAGE_KEY = 'spacehost.lang'
const I18nContext = createContext<I18nContextValue | null>(null)

function readLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'id' || v === 'en') return v
  } catch {
    // ignore
  }
  return 'id'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)

  const setLang = (next: Lang) => {
    setLangState(next)
    document.documentElement.lang = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore
    }
  }

  const toggleLang = () => setLang(lang === 'id' ? 'en' : 'id')
  const tr = (idText: string, enText: string) => (lang === 'id' ? idText : enText)

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, tr }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
