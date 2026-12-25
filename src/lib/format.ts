export const NANO = 1e9

export function nanoToUnit(nano: number | null | undefined): number {
  return (nano ?? 0) / NANO
}

export function unitToNano(unit: number): number {
  return Math.round(unit * NANO)
}

export function formatMoney(
  amount: number,
  currency: 'usd' | 'idr' | string = 'usd',
  decimals?: number,
): string {
  const isIdr = currency.toLowerCase() === 'idr'
  if (isIdr) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount)
  }
  const maxFrac = decimals ?? (amount !== 0 && Math.abs(amount) < 0.01 ? 6 : Math.abs(amount) < 1 ? 4 : 2)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount === 0 ? 2 : Math.min(2, maxFrac),
    maximumFractionDigits: maxFrac,
  }).format(amount)
}

export function formatNano(
  nano: number | null | undefined,
  currency: 'usd' | 'idr' | string = 'usd',
  idrPerUsd = 18400,
): string {
  const usd = nanoToUnit(nano)
  if (currency.toLowerCase() === 'idr') {
    return formatMoney(usd * (idrPerUsd > 0 ? idrPerUsd : 18400), 'idr')
  }
  return formatMoney(usd, 'usd')
}

export function formatPerMillion(
  perToken: string | number | null | undefined,
  currency: 'usd' | 'idr' | string = 'usd',
  idrPerUsd = 18400,
): string {
  const val = Number(perToken ?? 0)
  if (!Number.isFinite(val) || val <= 0) return 'GRATIS'
  const perM = val * 1_000_000
  if (currency.toLowerCase() === 'idr') {
    const idr = perM * (idrPerUsd > 0 ? idrPerUsd : 18400)
    return idr < 100
      ? `Rp${idr.toFixed(0)}`
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(idr)
  }
  return perM < 0.01 ? `$${perM.toFixed(4)}` : `$${perM.toFixed(2)}`
}

export function formatCompact(n: number | null | undefined): string {
  const v = n ?? 0
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 100_000 ? 0 : 1)}K`
  return new Intl.NumberFormat('en-US').format(v)
}

export function formatContext(len: number | null | undefined): string {
  if (!len || len <= 0) return '—'
  if (len >= 1_000_000) return `${(len / 1_000_000).toFixed(len % 1_000_000 === 0 ? 0 : 1)}M`
  return `${Math.round(len / 1000)}K`
}

export function formatDate(iso: string | null | undefined, lang: 'id' | 'en' = 'id'): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(iso: string | null | undefined, lang: 'id' | 'en' = 'id'): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
