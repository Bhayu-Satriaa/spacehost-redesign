import type { ReactNode } from 'react'

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="empty-state">
      {icon && <div style={{ color: 'var(--brand)', opacity: 0.9 }}>{icon}</div>}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div style={{ marginTop: '0.35rem' }}>{action}</div>}
    </div>
  )
}
