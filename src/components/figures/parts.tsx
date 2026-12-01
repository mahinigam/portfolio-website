/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'

export const INK = 'var(--ink)'
export const ACCENT = 'var(--accent)'
export const MUTED = 'var(--muted)'
export const DATA_FONT = 'var(--font-data-stack)'

/** Deterministic PRNG so a figure looks identical on every render and build. */
export function makeRng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface NoteProps {
  x: number
  y: number
  children: ReactNode
  size?: number
  fill?: string
  anchor?: 'start' | 'middle' | 'end'
  weight?: number
  minor?: boolean
  rotate?: number
  opacity?: number
}

export function Note({
  x,
  y,
  children,
  size = 9.5,
  fill = MUTED,
  anchor = 'start',
  weight = 400,
  minor = false,
  rotate,
  opacity,
}: NoteProps) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fillOpacity={opacity}
      fontFamily={DATA_FONT}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      letterSpacing={minor ? '0.04em' : undefined}
      transform={rotate === undefined ? undefined : `rotate(${rotate} ${x} ${y})`}
    >
      {children}
    </text>
  )
}

interface RuleProps {
  x1: number
  y1: number
  x2: number
  y2: number
  opacity?: number
  width?: number
  stroke?: string
  dash?: string
}

export function Rule({ x1, y1, x2, y2, opacity = 0.22, width = 1, stroke = INK, dash }: RuleProps) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={stroke}
      strokeOpacity={opacity}
      strokeWidth={width}
      strokeDasharray={dash}
    />
  )
}

interface ArrowProps extends RuleProps {
  accent?: boolean
  head?: number
}

export function Arrow({
  x1,
  y1,
  x2,
  y2,
  opacity = 0.4,
  width = 1,
  dash,
  accent = false,
  head = 4,
}: ArrowProps) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const spread = 0.45
  const a = `${x2 - head * Math.cos(angle - spread)},${y2 - head * Math.sin(angle - spread)}`
  const b = `${x2 - head * Math.cos(angle + spread)},${y2 - head * Math.sin(angle + spread)}`
  const color = accent ? ACCENT : INK
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeOpacity={opacity}
        strokeWidth={width}
        strokeDasharray={dash}
      />
      <polygon points={`${x2},${y2} ${a} ${b}`} fill={color} fillOpacity={Math.min(1, opacity + 0.2)} />
    </g>
  )
}

interface BracketProps {
  x: number
  y: number
  w: number
  h: number
  accent?: boolean
  opacity?: number
}

export function Bracket({ x, y, w, h, accent = false, opacity = 0.5 }: BracketProps) {
  const color = accent ? ACCENT : INK
  const arm = 6
  return (
    <g stroke={color} strokeOpacity={opacity} strokeWidth="1" fill="none">
      <path d={`M${x + arm} ${y} H${x} V${y + arm}`} />
      <path d={`M${x + w - arm} ${y} H${x + w} V${y + arm}`} />
      <path d={`M${x + w} ${y + h - arm} V${y + h} H${x + w - arm}`} />
      <path d={`M${x + arm} ${y + h} H${x} V${y + h - arm}`} />
    </g>
  )
}

export function Cylinder({
  x,
  y,
  w,
  h,
  accent = false,
}: {
  x: number
  y: number
  w: number
  h: number
  accent?: boolean
}) {
  const color = accent ? ACCENT : INK
  const ry = Math.min(4, h / 4)
  return (
    <g fill="none" stroke={color} strokeOpacity={accent ? 0.9 : 0.55} strokeWidth="1.1">
      <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry={ry} />
      <path d={`M${x} ${y} V${y + h} A${w / 2} ${ry} 0 0 0 ${x + w} ${y + h} V${y}`} />
      <ellipse cx={x + w / 2} cy={y + h} rx={w / 2} ry={ry} />
    </g>
  )
}

interface LegendItem {
  shape: 'dot' | 'square' | 'line' | 'ring' | 'diamond'
  label: string
  accent?: boolean
}

export function Legend({ x, y, items, gap = 13 }: { x: number; y: number; items: readonly LegendItem[]; gap?: number }) {
  return (
    <g>
      {items.map((item, index) => {
        const cy = y + index * gap
        const color = item.accent ? ACCENT : INK
        return (
          <g key={item.label}>
            {item.shape === 'dot' && <circle cx={x + 3} cy={cy - 3} r="2.4" fill={color} fillOpacity="0.8" />}
            {item.shape === 'square' && (
              <rect x={x} y={cy - 6} width="6" height="6" fill={color} fillOpacity="0.55" />
            )}
            {item.shape === 'diamond' && (
              <path d={`M${x + 3} ${cy - 7} L${x + 7} ${cy - 3} L${x + 3} ${cy + 1} L${x - 1} ${cy - 3} Z`} fill={color} fillOpacity="0.6" />
            )}
            {item.shape === 'ring' && (
              <circle cx={x + 3} cy={cy - 3} r="3.2" fill="none" stroke={color} strokeOpacity="0.7" strokeWidth="1" />
            )}
            {item.shape === 'line' && (
              <line x1={x - 1} y1={cy - 3} x2={x + 9} y2={cy - 3} stroke={color} strokeOpacity="0.5" strokeWidth="1.2" />
            )}
            <Note x={x + 12} y={cy} size={8.2} minor>
              {item.label}
            </Note>
          </g>
        )
      })}
    </g>
  )
}

interface DotFieldProps {
  x: number
  y: number
  w: number
  h: number
  step?: number
  r?: number
  opacity?: number
  seed?: number
  skip?: number
}

export function DotField({
  x,
  y,
  w,
  h,
  step = 9,
  r = 1,
  opacity = 0.22,
  seed = 7,
  skip = 0.18,
}: DotFieldProps) {
  const rand = makeRng(seed)
  const dots: { cx: number; cy: number; r: number }[] = []
  for (let yy = y; yy <= y + h; yy += step) {
    for (let xx = x; xx <= x + w; xx += step) {
      if (rand() < skip) continue
      dots.push({
        cx: xx + (rand() - 0.5) * 1.6,
        cy: yy + (rand() - 0.5) * 1.6,
        r: r * (0.6 + rand() * 0.7),
      })
    }
  }
  return (
    <g fill={INK} fillOpacity={opacity}>
      {dots.map((dot, index) => (
        <circle key={index} cx={dot.cx} cy={dot.cy} r={dot.r} />
      ))}
    </g>
  )
}

export function Ruler({
  x,
  y,
  w,
  ticks,
  label,
  accentAt,
}: {
  x: number
  y: number
  w: number
  ticks: readonly string[]
  label?: string
  accentAt?: number
}) {
  return (
    <g>
      <Rule x1={x} y1={y} x2={x + w} y2={y} opacity={0.4} />
      {ticks.map((tick, index) => {
        const tx = x + (w / (ticks.length - 1)) * index
        return (
          <g key={tick}>
            <Rule
              x1={tx}
              y1={y - 4}
              x2={tx}
              y2={y + 4}
              opacity={accentAt === index ? 1 : 0.5}
              stroke={accentAt === index ? ACCENT : INK}
            />
            <Note x={tx} y={y + 14} size={8} anchor={index === 0 ? 'start' : index === ticks.length - 1 ? 'end' : 'middle'} minor>
              {tick}
            </Note>
          </g>
        )
      })}
      {label && (
        <Note x={x + w / 2} y={y + 27} size={8} anchor="middle" minor>
          {label}
        </Note>
      )}
    </g>
  )
}

/** Bordered instrument panel with a small caption inside its top-left corner. */
export function Panel({
  x,
  y,
  w,
  h,
  label,
  accent = false,
  dashed = false,
  fill,
  children,
}: {
  x: number
  y: number
  w: number
  h: number
  label?: string
  accent?: boolean
  dashed?: boolean
  fill?: string
  children?: ReactNode
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={fill ?? 'none'}
        stroke={accent ? ACCENT : INK}
        strokeOpacity={accent ? 0.55 : 0.22}
        strokeWidth="1"
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      {label && (
        <>
          <Note x={x + 7} y={y + 12} size={8} anchor="start" minor opacity={0.9}>
            {label}
          </Note>
          <Rule x1={x} y1={y + 18} x2={x + w} y2={y + 18} opacity={0.14} />
        </>
      )}
      {children}
    </g>
  )
}

export function Chip({
  x,
  y,
  label,
  accent = false,
  anchor = 'start',
  size = 8,
}: {
  x: number
  y: number
  label: string
  accent?: boolean
  anchor?: 'start' | 'middle' | 'end'
  size?: number
}) {
  const w = label.length * (size * 0.62) + 10
  const h = size + 7
  const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x
  return (
    <g>
      <rect
        x={left}
        y={y - h + 3}
        width={w}
        height={h}
        fill={accent ? ACCENT : 'none'}
        fillOpacity={accent ? 0.12 : 0}
        stroke={accent ? ACCENT : INK}
        strokeOpacity={accent ? 0.8 : 0.3}
      />
      <Note x={left + 5} y={y} size={size} fill={accent ? ACCENT : MUTED}>
        {label}
      </Note>
    </g>
  )
}

export function Sparkline({
  values,
  x,
  y,
  w,
  h,
  accent = false,
  fill = false,
  opacity = 0.65,
}: {
  values: readonly number[]
  x: number
  y: number
  w: number
  h: number
  accent?: boolean
  fill?: boolean
  opacity?: number
}) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, index) => {
    const px = x + (w / (values.length - 1)) * index
    const py = y + h - ((value - min) / span) * h
    return `${px},${py}`
  })
  const color = accent ? ACCENT : INK
  return (
    <g>
      {fill && (
        <polygon
          points={`${x},${y + h} ${points.join(' ')} ${x + w},${y + h}`}
          fill={color}
          fillOpacity="0.08"
        />
      )}
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeOpacity={opacity}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle
        cx={x + w}
        cy={Number(points[points.length - 1].split(',')[1])}
        r="1.8"
        fill={color}
        fillOpacity={opacity + 0.2}
      />
    </g>
  )
}

export function Bars({
  x,
  y,
  w,
  h,
  values,
  accentIndex = -1,
  opacity = 0.3,
}: {
  x: number
  y: number
  w: number
  h: number
  values: readonly number[]
  accentIndex?: number
  opacity?: number
}) {
  const max = Math.max(...values) || 1
  const gap = 1.5
  const bw = (w - gap * (values.length - 1)) / values.length
  return (
    <g>
      {values.map((value, index) => {
        const bh = Math.max(1, (value / max) * h)
        return (
          <rect
            key={index}
            x={x + index * (bw + gap)}
            y={y + h - bh}
            width={bw}
            height={bh}
            fill={index === accentIndex ? ACCENT : INK}
            fillOpacity={index === accentIndex ? 0.9 : opacity}
          />
        )
      })}
    </g>
  )
}

/** Diagonal hatching, using the pattern definitions carried by the plate frame. */
export function Hatch({
  x,
  y,
  w,
  h,
  tone = 'ink',
}: {
  x: number
  y: number
  w: number
  h: number
  tone?: 'ink' | 'accent'
}) {
  return <rect x={x} y={y} width={w} height={h} fill={`url(#fig-hatch-${tone})`} />
}

export function Cross({ x, y, size = 4, accent = false, opacity = 0.6 }: { x: number; y: number; size?: number; accent?: boolean; opacity?: number }) {
  const color = accent ? ACCENT : INK
  return (
    <g stroke={color} strokeOpacity={opacity} strokeWidth="1">
      <line x1={x - size} y1={y} x2={x + size} y2={y} />
      <line x1={x} y1={y - size} x2={x} y2={y + size} />
    </g>
  )
}

/** Node with an optional label; used by every network-shaped plate. */
export function Node({
  x,
  y,
  r = 3,
  accent = false,
  shape = 'circle',
  opacity = 0.7,
}: {
  x: number
  y: number
  r?: number
  accent?: boolean
  shape?: 'circle' | 'square' | 'diamond'
  opacity?: number
}) {
  const color = accent ? ACCENT : INK
  if (shape === 'square') {
    return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={color} fillOpacity={accent ? 1 : opacity} />
  }
  if (shape === 'diamond') {
    return (
      <path
        d={`M${x} ${y - r * 1.3} L${x + r * 1.3} ${y} L${x} ${y + r * 1.3} L${x - r * 1.3} ${y} Z`}
        fill={color}
        fillOpacity={accent ? 1 : opacity}
      />
    )
  }
  return <circle cx={x} cy={y} r={r} fill={color} fillOpacity={accent ? 1 : opacity} />
}
