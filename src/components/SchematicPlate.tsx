import type { ReactElement } from 'react'
import type { SchematicKind } from '../types/portfolio'

interface SchematicPlateProps {
  kind: SchematicKind
  title: string
  className?: string
  compact?: boolean
  figure?: string
}

const INK = 'var(--ink)'
const ACCENT = 'var(--accent)'

function Graph() {
  const nodes = [
    [120, 90], [250, 60], [380, 110], [470, 210], [350, 300], [210, 300],
    [110, 220], [280, 180], [410, 330], [500, 110],
  ]
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 7], [7, 4], [2, 9], [7, 3],
  ]
  return (
    <>
      {edges.map(([a, b], index) => (
        <line
          key={index}
          x1={nodes[a][0]}
          y1={nodes[a][1]}
          x2={nodes[b][0]}
          y2={nodes[b][1]}
          stroke={INK}
          strokeOpacity={0.22}
          strokeWidth={1.2}
        />
      ))}
      {nodes.map(([x, y], index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={index === 7 ? 9 : 5}
          fill={index === 7 ? ACCENT : INK}
          fillOpacity={index === 7 ? 1 : 0.7}
        />
      ))}
      <rect x="330" y="160" width="46" height="30" fill="none" stroke={ACCENT} strokeWidth={1.2} />
    </>
  )
}

function Orbital() {
  return (
    <>
      {[0, 60, 120].map((rotation) => (
        <ellipse
          key={rotation}
          cx="300"
          cy="200"
          rx="180"
          ry="64"
          fill="none"
          stroke={INK}
          strokeOpacity={0.28}
          strokeWidth={1.2}
          transform={`rotate(${rotation} 300 200)`}
        />
      ))}
      <circle cx="300" cy="200" r="10" fill={ACCENT} />
      {[
        [440, 200], [220, 80], [360, 300],
      ].map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r="5" fill={INK} fillOpacity={0.7} />
      ))}
      <circle cx="300" cy="200" r="54" fill="none" stroke={INK} strokeOpacity={0.12} />
    </>
  )
}

function Stream() {
  return (
    <>
      {[110, 200, 290].map((y, lane) => (
        <g key={y}>
          <line x1="70" y1={y} x2="530" y2={y} stroke={INK} strokeOpacity={0.18} strokeWidth={1} />
          {[110, 210, 310, 410, 490].map((x, index) => (
            <rect
              key={x}
              x={x}
              y={y - 7}
              width={index === lane + 1 ? 42 : 22}
              height={14}
              fill={index === lane + 1 ? ACCENT : INK}
              fillOpacity={index === lane + 1 ? 0.9 : 0.28}
            />
          ))}
        </g>
      ))}
      <rect x="300" y="70" width="52" height="250" fill={ACCENT} fillOpacity={0.08} />
      <line x1="326" y1="70" x2="326" y2="320" stroke={ACCENT} strokeWidth={1} strokeDasharray="4 4" />
    </>
  )
}

function Upscale() {
  return (
    <>
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={80 + col * 34}
            y={110 + row * 34}
            width="28"
            height="28"
            fill={INK}
            fillOpacity={(row + col) % 2 === 0 ? 0.24 : 0.1}
          />
        )),
      )}
      <path d="M210 190 L270 190" stroke={ACCENT} strokeWidth={1.5} />
      <path d="M262 182 L272 190 L262 198" fill="none" stroke={ACCENT} strokeWidth={1.5} />
      {[0, 1].map((row) =>
        [0, 1].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={310 + col * 96}
            y={110 + row * 96}
            width="86"
            height="86"
            fill={INK}
            fillOpacity={(row + col) % 2 === 0 ? 0.24 : 0.1}
          />
        )),
      )}
      <rect x="300" y="100" width="204" height="204" fill="none" stroke={ACCENT} strokeWidth={1.2} />
    </>
  )
}

function Ring() {
  return (
    <>
      <circle cx="300" cy="200" r="130" fill="none" stroke={INK} strokeOpacity={0.16} strokeWidth={18} />
      <path
        d="M300 70 A130 130 0 0 1 430 200"
        fill="none"
        stroke={ACCENT}
        strokeWidth={18}
        strokeLinecap="butt"
      />
      <circle cx="300" cy="200" r="82" fill="none" stroke={INK} strokeOpacity={0.12} strokeWidth={1.2} />
      <circle cx="300" cy="200" r="4" fill={ACCENT} />
      <line x1="300" y1="200" x2="372" y2="128" stroke={INK} strokeOpacity={0.35} strokeWidth={1.2} />
      <circle cx="372" cy="128" r="4" fill={INK} fillOpacity={0.7} />
    </>
  )
}

function Constellation() {
  const stars = [
    [90, 280], [150, 190], [230, 230], [270, 120], [350, 170], [430, 110], [480, 220], [520, 300], [400, 310], [300, 330],
  ]
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 2]]
  return (
    <>
      {links.map(([a, b], index) => (
        <line
          key={index}
          x1={stars[a][0]}
          y1={stars[a][1]}
          x2={stars[b][0]}
          y2={stars[b][1]}
          stroke={INK}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
      ))}
      {stars.map(([x, y], index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={index === 3 || index === 6 ? 6 : 3.2}
          fill={index === 3 || index === 6 ? ACCENT : INK}
          fillOpacity={index === 3 || index === 6 ? 1 : 0.6}
        />
      ))}
    </>
  )
}

function Document() {
  return (
    <>
      <rect x="170" y="60" width="260" height="280" fill="none" stroke={INK} strokeOpacity={0.28} strokeWidth={1.2} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
        <line
          key={row}
          x1="200"
          y1={100 + row * 26}
          x2={row % 3 === 2 ? 340 : 400}
          y2={100 + row * 26}
          stroke={INK}
          strokeOpacity={0.16}
          strokeWidth={5}
        />
      ))}
      <rect x="196" y="146" width="168" height="58" fill="none" stroke={ACCENT} strokeWidth={1.4} />
      <rect x="196" y="146" width="168" height="58" fill={ACCENT} fillOpacity={0.06} />
      <circle cx="372" cy="176" r="4" fill={ACCENT} />
    </>
  )
}

function Queue() {
  return (
    <>
      {[110, 165, 220, 275].map((y, lane) => (
        <g key={y}>
          <line x1="80" y1={y} x2="520" y2={y} stroke={INK} strokeOpacity={0.16} strokeWidth={1} />
          {[0, 1, 2, 3].map((index) => (
            <rect
              key={index}
              x={100 + index * 72}
              y={y - 10}
              width="56"
              height="20"
              fill={INK}
              fillOpacity={lane === 1 && index === 2 ? 0.85 : 0.16}
            />
          ))}
        </g>
      ))}
      <rect x="316" y="145" width="56" height="20" fill={ACCENT} />
      <path d="M338 155 L344 161 L352 149" fill="none" stroke="var(--accent-ink)" strokeWidth={1.6} />
      <path d="M470 275 L510 275" stroke={ACCENT} strokeWidth={1.4} />
      <path d="M504 269 L512 275 L504 281" fill="none" stroke={ACCENT} strokeWidth={1.4} />
    </>
  )
}

const DRAWINGS: Record<SchematicKind, () => ReactElement> = {
  graph: Graph,
  orbital: Orbital,
  stream: Stream,
  upscale: Upscale,
  ring: Ring,
  constellation: Constellation,
  document: Document,
  queue: Queue,
}

export default function SchematicPlate({
  kind,
  title,
  className = '',
  compact = false,
  figure,
}: SchematicPlateProps) {
  const Drawing = DRAWINGS[kind]

  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      <svg
        viewBox="0 0 600 400"
        role="img"
        aria-label={`${title} schematic`}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <Drawing />
        {!compact && (
          <g stroke={INK} strokeOpacity="0.35" strokeWidth="1" fill="none">
            <path d="M20 34 V20 H34" />
            <path d="M566 20 H580 V34" />
            <path d="M580 366 V380 H566" />
            <path d="M34 380 H20 V366" />
          </g>
        )}
        {!compact && (
          <g>
            <line x1="470" y1="362" x2="530" y2="362" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
            <line x1="470" y1="358" x2="470" y2="366" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
            <line x1="500" y1="358" x2="500" y2="366" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
            <line x1="530" y1="358" x2="530" y2="366" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
          </g>
        )}
      </svg>
      {!compact && (
        <>
          <span className="absolute bottom-3 left-3 font-data text-[11px] capitalize tracking-[0.02em] text-muted">
            {figure ? `Fig. ${figure} — ` : ''}schematic
          </span>
          <span className="absolute top-3 right-3 font-data text-[11px] capitalize tracking-[0.02em] text-muted">
            {kind}
          </span>
        </>
      )}
    </div>
  )
}

export function SchematicGlyph({ kind }: { kind: SchematicKind }) {
  const ink = 'currentColor'
  return (
    <div className="grid h-full w-full place-items-center bg-surface text-ink/70">
      <svg viewBox="0 0 40 40" aria-hidden="true" className="size-8">
        {kind === 'graph' && (
          <>
            <line x1="8" y1="12" x2="20" y2="20" stroke={ink} strokeWidth="1.2" />
            <line x1="20" y1="20" x2="33" y2="11" stroke={ink} strokeWidth="1.2" />
            <line x1="20" y1="20" x2="31" y2="30" stroke={ink} strokeWidth="1.2" />
            <line x1="20" y1="20" x2="9" y2="30" stroke={ink} strokeWidth="1.2" />
            <circle cx="8" cy="12" r="2" fill={ink} />
            <circle cx="33" cy="11" r="2" fill={ink} />
            <circle cx="31" cy="30" r="2" fill={ink} />
            <circle cx="9" cy="30" r="2" fill={ink} />
            <circle cx="20" cy="20" r="3" fill="var(--accent)" />
          </>
        )}
        {kind === 'orbital' && (
          <>
            <ellipse cx="20" cy="20" rx="15" ry="6" fill="none" stroke={ink} strokeWidth="1.1" />
            <ellipse cx="20" cy="20" rx="15" ry="6" fill="none" stroke={ink} strokeWidth="1.1" transform="rotate(60 20 20)" />
            <ellipse cx="20" cy="20" rx="15" ry="6" fill="none" stroke={ink} strokeWidth="1.1" transform="rotate(120 20 20)" />
            <circle cx="20" cy="20" r="2.6" fill="var(--accent)" />
          </>
        )}
        {kind === 'stream' && (
          <>
            {[12, 20, 28].map((y, i) => (
              <g key={y}>
                <line x1="5" y1={y} x2="35" y2={y} stroke={ink} strokeWidth="1" strokeOpacity="0.5" />
                <rect x={8 + i * 8} y={y - 2} width={i === 1 ? 9 : 4} height="4" fill={i === 1 ? 'var(--accent)' : ink} />
              </g>
            ))}
          </>
        )}
        {kind === 'upscale' && (
          <>
            <rect x="6" y="14" width="10" height="10" fill={ink} fillOpacity="0.35" />
            <path d="M19 20 H25" stroke={ink} strokeWidth="1.2" />
            <path d="M23 17 L26 20 L23 23" fill="none" stroke={ink} strokeWidth="1.2" />
            <rect x="27" y="10" width="9" height="9" fill="none" stroke="var(--accent)" strokeWidth="1.2" />
            <rect x="27" y="21" width="9" height="9" fill="none" stroke={ink} strokeWidth="1" strokeOpacity="0.5" />
          </>
        )}
        {kind === 'ring' && (
          <>
            <circle cx="20" cy="20" r="13" fill="none" stroke={ink} strokeWidth="3" strokeOpacity="0.22" />
            <path d="M20 7 A13 13 0 0 1 33 20" fill="none" stroke="var(--accent)" strokeWidth="3" />
            <circle cx="20" cy="20" r="2" fill="var(--accent)" />
          </>
        )}
        {kind === 'constellation' && (
          <>
            <line x1="8" y1="28" x2="16" y2="16" stroke={ink} strokeWidth="0.9" strokeOpacity="0.6" />
            <line x1="16" y1="16" x2="25" y2="22" stroke={ink} strokeWidth="0.9" strokeOpacity="0.6" />
            <line x1="25" y1="22" x2="33" y2="12" stroke={ink} strokeWidth="0.9" strokeOpacity="0.6" />
            <line x1="25" y1="22" x2="30" y2="31" stroke={ink} strokeWidth="0.9" strokeOpacity="0.6" />
            <circle cx="8" cy="28" r="1.8" fill={ink} />
            <circle cx="16" cy="16" r="1.8" fill={ink} />
            <circle cx="25" cy="22" r="2.6" fill="var(--accent)" />
            <circle cx="33" cy="12" r="1.8" fill={ink} />
            <circle cx="30" cy="31" r="1.8" fill={ink} />
          </>
        )}
        {kind === 'document' && (
          <>
            <rect x="10" y="6" width="20" height="28" fill="none" stroke={ink} strokeWidth="1.2" />
            {[12, 17, 22, 27].map((y) => (
              <line key={y} x1="14" y1={y} x2="26" y2={y} stroke={ink} strokeWidth="1.6" strokeOpacity="0.45" />
            ))}
            <rect x="13" y="18" width="11" height="8" fill="none" stroke="var(--accent)" strokeWidth="1.1" />
          </>
        )}
        {kind === 'queue' && (
          <>
            {[12, 20, 28].map((y, lane) => (
              <g key={y}>
                <line x1="5" y1={y} x2="35" y2={y} stroke={ink} strokeWidth="1" strokeOpacity="0.4" />
                {[0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    x={8 + i * 9}
                    y={y - 2.5}
                    width="6"
                    height="5"
                    fill={lane === 1 && i === 1 ? 'var(--accent)' : ink}
                    fillOpacity={lane === 1 && i === 1 ? 1 : 0.35}
                  />
                ))}
              </g>
            ))}
          </>
        )}
      </svg>
    </div>
  )
}
