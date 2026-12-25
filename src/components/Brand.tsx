import { useTheme } from '../lib/theme'

export function BrandLogo({ forceDark = false, height = 26 }: { forceDark?: boolean; height?: number }) {
  const { resolved } = useTheme()
  const useWhite = forceDark || resolved === 'dark'
  return (
    <img
      src={useWhite ? '/images/spacehost-white.png' : '/images/spacehost-dark.png'}
      alt="SpaceHost"
      style={{ height, width: 'auto', objectFit: 'contain' }}
    />
  )
}

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <span className="sidebar-brand-mark">
      <img src="/logo.png" alt="" width={size} height={size} style={{ width: size, height: size }} />
      <span>spacehost</span>
    </span>
  )
}
