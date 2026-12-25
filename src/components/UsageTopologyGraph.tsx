import { useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { formatCompact } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { inferProvider, type ActivePulse } from '../lib/useRealtimeUsage'
import type { UsageLog } from '../lib/types'

export type TopologyGroupMode = 'model' | 'provider'

interface TopologyNode {
  id: string
  label: string
  sublabel: string
  monogram: string
  provider: string
  count: number
  lastLatency?: number
  lastStatus: number
  x: number
  y: number
}

const VIEW_W = 860
const VIEW_H = 520
const CX = VIEW_W / 2
const CY = VIEW_H / 2
const NODE_W = 192
const NODE_H = 54
const HUB_W = 196
const HUB_H = 60

function monogramOf(name: string): string {
  const s = name.toLowerCase()
  if (s.includes('openai') || s.startsWith('gpt') || s.startsWith('o3')) return 'OA'
  if (s.includes('anthropic') || s.includes('claude')) return 'AN'
  if (s.includes('gemini') || s.includes('google')) return 'GM'
  if (s.includes('deepseek')) return 'DS'
  if (s.includes('alibaba') || s.includes('qwen')) return 'QW'
  if (s.includes('xai') || s.includes('grok')) return 'XA'
  if (s.includes('byteplus') || s.includes('seed')) return 'BP'
  if (s.includes('tencent') || s.includes('hunyuan')) return 'TC'
  if (s.includes('sumopod')) return 'SP'
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'AI'
}

function shortLabel(s: string, max = 21): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

function pulseColor(statusCode: number): string {
  if (statusCode === 429) return '#f4b434'
  if (statusCode >= 400) return '#f06565'
  return '#38b8dc' // SpaceHost Cyan
}

function computePosition(index: number, total: number): { x: number; y: number } {
  if (total === 1) return { x: CX, y: CY - 165 }
  if (total === 2) return { x: CX + (index === 0 ? -245 : 245), y: CY }
  if (total === 3) {
    const pts = [
      { x: CX, y: CY - 170 },
      { x: CX + 255, y: CY + 100 },
      { x: CX - 255, y: CY + 100 },
    ]
    return pts[index]
  }
  if (total === 4) {
    // Classic 9Router cardinal cross layout
    const pts = [
      { x: CX, y: CY - 176 },
      { x: CX + 275, y: CY },
      { x: CX, y: CY + 176 },
      { x: CX - 275, y: CY },
    ]
    return pts[index]
  }
  // Smooth ellipse for 5..10 nodes starting from top
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2
  const rx = 292
  const ry = 186
  return {
    x: CX + Math.cos(angle) * rx,
    y: CY + Math.sin(angle) * ry,
  }
}

function buildEdgePath(targetX: number, targetY: number): { d: string; x1: number; y1: number; x2: number; y2: number } {
  const dx = targetX - CX
  const dy = targetY - CY
  const vertical = Math.abs(dy) >= Math.abs(dx) * 0.72

  if (vertical) {
    const sign = dy >= 0 ? 1 : -1
    const x1 = CX
    const y1 = CY + sign * (HUB_H / 2)
    const x2 = targetX
    const y2 = targetY - sign * (NODE_H / 2)
    const cOffset = Math.max(40, Math.abs(y2 - y1) * 0.45)
    // Gentle organic S-curve just like the 9Router screenshot
    const sway = Math.abs(dx) < 12 ? 20 * sign : 0
    return {
      d: `M ${x1} ${y1} C ${x1 + sway} ${y1 + sign * cOffset}, ${x2 - sway} ${y2 - sign * cOffset}, ${x2} ${y2}`,
      x1,
      y1,
      x2,
      y2,
    }
  }
  const sign = dx >= 0 ? 1 : -1
  const x1 = CX + sign * (HUB_W / 2)
  const y1 = CY
  const x2 = targetX - sign * (NODE_W / 2)
  const y2 = targetY
  const cOffset = Math.max(48, Math.abs(x2 - x1) * 0.48)
  return {
    d: `M ${x1} ${y1} C ${x1 + sign * cOffset} ${y1}, ${x2 - sign * cOffset} ${y2}, ${x2} ${y2}`,
    x1,
    y1,
    x2,
    y2,
  }
}

export function UsageTopologyGraph({
  hubName,
  hubSub,
  logs,
  catalogMap,
  pulses,
  groupMode,
  onGroupModeChange,
  hoveredTarget,
  selectedTarget,
  onHoverTarget,
  onSelectTarget,
  live,
}: {
  hubName: string
  hubSub: string
  logs: UsageLog[]
  catalogMap: Map<string, string>
  pulses: Map<string, ActivePulse>
  groupMode: TopologyGroupMode
  onGroupModeChange: (mode: TopologyGroupMode) => void
  hoveredTarget: string | null
  selectedTarget: string | null
  onHoverTarget: (id: string | null) => void
  onSelectTarget: (id: string | null) => void
  live: boolean
}) {
  const { tr } = useI18n()
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const nodes: TopologyNode[] = useMemo(() => {
    const agg = new Map<
      string,
      { label: string; provider: string; count: number; lastLatency?: number; lastStatus: number }
    >()
    for (const l of logs) {
      const model = l.model_slug || l.model || 'unknown'
      const provider = inferProvider(model, catalogMap, l.provider)
      const key = groupMode === 'model' ? model : provider
      const existing = agg.get(key)
      const st = Number(l.status_code ?? l.status ?? 200)
      if (!existing) {
        agg.set(key, {
          label: key,
          provider,
          count: 1,
          lastLatency: l.latency_ms,
          lastStatus: st,
        })
      } else {
        existing.count += 1
      }
    }
    const sorted = [...agg.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)

    return sorted.map(([id, info], idx) => {
      const pos = computePosition(idx, sorted.length)
      return {
        id,
        label: info.label,
        sublabel:
          groupMode === 'model'
            ? `${info.provider} · ${info.count} req`
            : `${info.count} req${info.lastLatency ? ` · ${info.lastLatency}ms` : ''}`,
        monogram: monogramOf(groupMode === 'model' ? info.provider : info.label),
        provider: info.provider,
        count: info.count,
        lastLatency: info.lastLatency,
        lastStatus: info.lastStatus,
        x: pos.x,
        y: pos.y,
      }
    })
  }, [logs, catalogMap, groupMode])

  const anyActivePulse = useMemo(() => {
    for (const n of nodes) {
      if (pulses.has(`${groupMode}:${n.id}`)) return true
    }
    return false
  }, [nodes, pulses, groupMode])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    dragRef.current = { x: e.clientX, y: e.clientY, ox: pan.x, oy: pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    setPan({
      x: dragRef.current.ox + (e.clientX - dragRef.current.x),
      y: dragRef.current.oy + (e.clientY - dragRef.current.y),
    })
  }

  const onPointerUp = () => {
    dragRef.current = null
  }

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const next = Math.min(1.8, Math.max(0.6, zoom + (e.deltaY > 0 ? -0.1 : 0.1)))
    setZoom(Number(next.toFixed(2)))
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div
      className="topo-canvas"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
    >
      {/* Top Overlay: Group toggle + live badge */}
      <div className="topo-overlay-top">
        <div className="topo-toggle" role="tablist" aria-label={tr('Mode node', 'Node grouping')}>
          <button
            type="button"
            role="tab"
            aria-selected={groupMode === 'model'}
            className={groupMode === 'model' ? 'active' : ''}
            onClick={() => {
              onGroupModeChange('model')
              onSelectTarget(null)
            }}
          >
            Model
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={groupMode === 'provider'}
            className={groupMode === 'provider' ? 'active' : ''}
            onClick={() => {
              onGroupModeChange('provider')
              onSelectTarget(null)
            }}
          >
            Provider
          </button>
        </div>

        <div className="topo-meta-pill">
          <span className={`topo-dot ${live ? (anyActivePulse ? 'pulse' : 'ok') : ''}`} />
          <span>
            {nodes.length} {groupMode === 'model' ? tr('model aktif', 'active models') : tr('provider', 'providers')}
          </span>
        </div>
      </div>

      {/* Main SVG Topology */}
      <div className="topo-stage">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="topo-svg"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <defs>
            <filter id="sh-edge-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="sh-hub-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Connections */}
          {nodes.map((n) => {
            const edge = buildEdgePath(n.x, n.y)
            const pulse = pulses.get(`${groupMode}:${n.id}`)
            const isHovered = hoveredTarget === n.id || hoveredTarget === n.provider
            const isSelected = selectedTarget === n.id
            const active = Boolean(pulse || isHovered || isSelected)
            const color = pulse ? pulseColor(pulse.statusCode) : '#38b8dc'
            const pathId = `edge-${groupMode}-${n.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`

            return (
              <g key={n.id}>
                {/* Base hairline path */}
                <path
                  id={pathId}
                  d={edge.d}
                  fill="none"
                  stroke={active ? color : '#283647'}
                  strokeWidth={active ? 1.85 : 1.15}
                  strokeOpacity={active ? 0.92 : 0.65}
                  filter={pulse ? 'url(#sh-edge-glow)' : undefined}
                  style={{ transition: 'stroke 240ms ease, stroke-width 240ms ease, stroke-opacity 240ms ease' }}
                />

                {/* Flowing dashed sheen while active */}
                {pulse && (
                  <>
                    <path
                      d={edge.d}
                      fill="none"
                      stroke={color}
                      strokeWidth={2.2}
                      strokeDasharray="10 18"
                      strokeLinecap="round"
                      className="topo-flow-dash"
                    />
                    <circle r="4" fill={color} filter="url(#sh-edge-glow)">
                      <animateMotion dur="1.15s" repeatCount="indefinite" path={edge.d} />
                    </circle>
                    <circle r="2.6" fill="#ffffff">
                      <animateMotion dur="1.15s" repeatCount="indefinite" path={edge.d} />
                    </circle>
                  </>
                )}
              </g>
            )
          })}

          {/* Center User Hub */}
          <g transform={`translate(${CX - HUB_W / 2}, ${CY - HUB_H / 2})`}>
            <rect
              width={HUB_W}
              height={HUB_H}
              rx={6}
              fill="#111a24"
              stroke={anyActivePulse ? '#38b8dc' : '#1b97bb'}
              strokeWidth={anyActivePulse ? 1.8 : 1.3}
              filter={anyActivePulse ? 'url(#sh-hub-glow)' : undefined}
              style={{ transition: 'stroke 220ms ease' }}
            />
            <image href="/logo.png" x={14} y={14} width={32} height={32} />
            <text
              x={56}
              y={27}
              fill="#f5f7f9"
              fontFamily="JetBrains Mono, monospace"
              fontSize="13"
              fontWeight="700"
            >
              {shortLabel(hubName, 14)}
            </text>
            <text
              x={56}
              y={44}
              fill="#7fd0e8"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              {shortLabel(hubSub, 18)}
            </text>
          </g>

          {/* Outer Model / Provider Nodes */}
          {nodes.map((n) => {
            const pulse = pulses.get(`${groupMode}:${n.id}`)
            const isHovered = hoveredTarget === n.id || hoveredTarget === n.provider
            const isSelected = selectedTarget === n.id
            const color = pulse ? pulseColor(pulse.statusCode) : '#38b8dc'
            const highlighted = Boolean(pulse || isHovered || isSelected)

            return (
              <g
                key={`node-${n.id}`}
                transform={`translate(${n.x - NODE_W / 2}, ${n.y - NODE_H / 2})`}
                className="topo-node"
                onMouseEnter={() => onHoverTarget(n.id)}
                onMouseLeave={() => onHoverTarget(null)}
                onClick={() => onSelectTarget(selectedTarget === n.id ? null : n.id)}
              >
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  rx={5}
                  fill={highlighted ? '#15202c' : '#121820'}
                  stroke={highlighted ? color : '#283444'}
                  strokeWidth={highlighted ? 1.55 : 1}
                  filter={pulse ? 'url(#sh-edge-glow)' : undefined}
                />
                {/* Monogram square */}
                <rect x={10} y={11} width={32} height={32} rx={4} fill="#1b2430" stroke={highlighted ? color : '#2e3b4c'} strokeWidth={0.9} />
                <text
                  x={26}
                  y={31}
                  textAnchor="middle"
                  fill={highlighted ? color : '#a9b8c7'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="11"
                  fontWeight="700"
                >
                  {n.monogram}
                </text>

                {/* Label */}
                <text
                  x={52}
                  y={24}
                  fill={highlighted ? '#ffffff' : '#e6edf3'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {shortLabel(n.label, 17)}
                </text>
                <text
                  x={52}
                  y={40}
                  fill="#8597aa"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9.5"
                >
                  {shortLabel(n.sublabel, 20)}
                </text>

                {/* Active pulse pill */}
                {pulse && (
                  <g transform={`translate(${NODE_W - 62}, -10)`}>
                    <rect width={60} height={18} rx={3} fill="#0e1319" stroke={color} strokeWidth={1} />
                    <text
                      x={30}
                      y={12}
                      textAnchor="middle"
                      fill={color}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9"
                      fontWeight="600"
                    >
                      +{formatCompact(pulse.tokens)}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {nodes.length === 0 && (
            <text
              x={CX}
              y={CY + 78}
              textAnchor="middle"
              fill="#7c8f9f"
              fontFamily="JetBrains Mono, monospace"
              fontSize="12"
            >
              {tr('Menunggu request pertama untuk membentuk koneksi...', 'Waiting for requests to build live topology...')}
            </text>
          )}
        </svg>
      </div>

      {/* Bottom-left Zoom Controls (like 9Router reference) */}
      <div className="topo-controls">
        <button
          type="button"
          onClick={() => setZoom((z) => Number(Math.min(1.8, z + 0.15).toFixed(2)))}
          title={tr('Perbesar', 'Zoom in')}
          aria-label={tr('Perbesar', 'Zoom in')}
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Number(Math.max(0.6, z - 0.15).toFixed(2)))}
          title={tr('Perkecil', 'Zoom out')}
          aria-label={tr('Perkecil', 'Zoom out')}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={resetView}
          title={tr('Reset tampilan', 'Fit view')}
          aria-label={tr('Reset tampilan', 'Fit view')}
        >
          <Maximize2 size={13} />
        </button>
      </div>

      {/* Bottom-right hint */}
      <div className="topo-hint mono">
        {selectedTarget
          ? tr(`Filter aktif: ${selectedTarget} (klik node untuk hapus)`, `Filtered: ${selectedTarget} (click node to clear)`)
          : tr('Klik node untuk filter · Drag untuk geser · Ctrl+scroll zoom', 'Click node to filter · Drag to pan · Ctrl+scroll zoom')}
      </div>
    </div>
  )
}
