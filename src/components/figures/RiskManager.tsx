import { ACCENT, INK, MUTED, Node, Note, Panel, makeRng } from './parts'

const HEAT = (() => {
  const rand = makeRng(91)
  return Array.from({ length: 96 }, (_, index) => {
    const hot = [21, 22, 33, 34, 46, 57, 58].includes(index)
    return hot ? 0.9 + rand() * 0.1 : rand() * 0.62
  })
})()

const NETWORK = [
  { x: 250, y: 74, kind: 'account' as const },
  { x: 292, y: 60, kind: 'account' as const },
  { x: 338, y: 64, kind: 'account' as const },
  { x: 372, y: 92, kind: 'account' as const },
  { x: 378, y: 130, kind: 'account' as const },
  { x: 352, y: 160, kind: 'account' as const },
  { x: 310, y: 174, kind: 'account' as const },
  { x: 270, y: 158, kind: 'account' as const },
  { x: 242, y: 130, kind: 'account' as const },
  { x: 236, y: 96, kind: 'account' as const },
  { x: 300, y: 112, kind: 'merchant' as const },
  { x: 340, y: 116, kind: 'merchant' as const },
  { x: 286, y: 136, kind: 'merchant' as const },
  { x: 322, y: 88, kind: 'device' as const },
  { x: 266, y: 114, kind: 'device' as const },
  { x: 352, y: 138, kind: 'device' as const },
]

const RING = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const RING_EDGES: [number, number][] = RING.map((_, index) => [RING[index], RING[(index + 1) % RING.length]])

const RADIAL: [number, number][] = [
  [0, 13],
  [0, 14],
  [1, 13],
  [1, 10],
  [2, 13],
  [2, 11],
  [3, 15],
  [3, 11],
  [4, 15],
  [4, 12],
  [5, 15],
  [5, 12],
  [6, 12],
  [6, 14],
  [7, 14],
  [7, 12],
  [8, 14],
  [8, 10],
  [9, 14],
  [9, 10],
  [10, 14],
  [11, 15],
  [12, 15],
  [12, 14],
]

const SHAP = [
  ['ring size', 0.42],
  ['txn velocity', 0.31],
  ['device reuse', 0.24],
  ['merchant age', -0.12],
  ['geo shift', -0.08],
] as const

const LEDGER = [
  ['merchant 042', '0.94', 'ring 14', 'block', 'saved $18.2k'],
  ['merchant 117', '0.81', 'ring 14', 'review', 'held $4.1k'],
  ['merchant 203', '0.63', 'ring 09', 'review', 'held $2.6k'],
  ['merchant 318', '0.21', '—', 'approve', 'earned $1.9k'],
] as const

export default function RiskManager() {
  return (
    <g>
      <Panel x={24} y={38} w={184} h={168} label="MERCHANT ROLLUP / 6.3M" />
      <g>
        {HEAT.map((value, index) => {
          const col = index % 12
          const row = Math.floor(index / 12)
          return (
            <rect
              key={index}
              x={34 + col * 13}
              y={62 + row * 12.4}
              width={12}
              height={11.4}
              fill={value > 0.86 ? ACCENT : INK}
              fillOpacity={value > 0.86 ? 0.82 : 0.06 + value * 0.3}
            />
          )
        })}
        <rect x={34} y={62} width={156} height={99.2} fill="none" stroke={INK} strokeOpacity="0.2" />
        <Note x={34} y={176} size={6.2} minor>
          12 weeks
        </Note>
        <Note x={190} y={176} size={6.2} anchor="end" minor>
          merchant risk
        </Note>
        <line x1={34} y1={186} x2={190} y2={186} stroke={INK} strokeOpacity="0.18" />
        <Note x={34} y={198} size={6.2} minor>
          rows aggregated
        </Note>
        <Note x={190} y={198} size={7} anchor="end" fill={ACCENT}>
          6.3M
        </Note>
      </g>

      <Panel x={216} y={38} w={196} h={210} label="ABUSE RING / NETWORKX" />
      <g>
        <path
          d={RING.map((node, index) => `${index === 0 ? 'M' : 'L'}${NETWORK[node].x} ${NETWORK[node].y}`).join(' ') + ' Z'}
          fill={ACCENT}
          fillOpacity="0.05"
          stroke={ACCENT}
          strokeOpacity="0.35"
          strokeDasharray="3 4"
        />
        {RADIAL.map(([a, b], index) => (
          <line
            key={index}
            x1={NETWORK[a].x}
            y1={NETWORK[a].y}
            x2={NETWORK[b].x}
            y2={NETWORK[b].y}
            stroke={INK}
            strokeOpacity="0.18"
            strokeWidth="0.9"
          />
        ))}
        {RING_EDGES.map(([a, b], index) => (
          <line
            key={index}
            x1={NETWORK[a].x}
            y1={NETWORK[a].y}
            x2={NETWORK[b].x}
            y2={NETWORK[b].y}
            stroke={ACCENT}
            strokeOpacity="0.55"
            strokeWidth="1.1"
          />
        ))}
        {NETWORK.map((node, index) => (
          <Node
            key={index}
            x={node.x}
            y={node.y}
            r={node.kind === 'merchant' ? 3.6 : 3}
            shape={node.kind === 'merchant' ? 'square' : node.kind === 'device' ? 'diamond' : 'circle'}
            accent={RING.includes(index) && index < 6}
            opacity={0.55}
          />
        ))}
        <line x1={262} y1={126} x2={282} y2={116} stroke={ACCENT} strokeOpacity="0.5" strokeWidth="0.8" />
        <Note x={286} y={104} size={6} fill={ACCENT}>
          shared device
        </Note>
        <Note x={226} y={206} size={6} minor>
          ring risk
        </Note>
        <rect x={272} y={201} width={70} height={4} fill={INK} fillOpacity="0.1" />
        <rect x={272} y={201} width={66} height={4} fill={ACCENT} fillOpacity="0.85" />
        <Note x={402} y={206} size={6} anchor="end" fill={ACCENT}>
          0.94
        </Note>
        <Note x={226} y={220} size={5.8} minor>
          ring 14 · 10 accounts · 3 merchants · 4 devices
        </Note>
        <Note x={226} y={238} size={5.8} minor>
          ● account · ■ merchant · ◆ device
        </Note>
        <Note x={402} y={186} size={5.8} anchor="end" fill={ACCENT}>
          cycle detected
        </Note>
      </g>

      <Panel x={424} y={38} w={152} h={118} label="ROI / THRESHOLD" />
      <g>
        <line x1={434} y1={146} x2={566} y2={146} stroke={INK} strokeOpacity="0.3" />
        <line x1={434} y1={72} x2={434} y2={146} stroke={INK} strokeOpacity="0.3" />
        <path d="M434 142 L566 82" fill="none" stroke={INK} strokeOpacity="0.3" strokeDasharray="3 3" />
        <path d="M434 138 C470 128 486 92 500 84 C516 76 538 92 566 108" fill="none" stroke={ACCENT} strokeOpacity="0.85" strokeWidth="1.3" />
        <path d="M434 140 C462 142 478 132 492 108 C508 84 536 78 566 88" fill="none" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
        <line x1={492} y1={76} x2={492} y2={146} stroke={ACCENT} strokeOpacity="0.5" strokeDasharray="2 3" />
        <circle cx={492} cy={104} r="3" fill={ACCENT} />
        <Note x={496} y={102} size={6} fill={ACCENT}>
          optimum
        </Note>
        <Note x={434} y={64} size={6.2} minor>
          net savings
        </Note>
        <text x={566} y={70} fill={ACCENT} fontFamily="var(--font-data-stack)" fontSize="15" textAnchor="end" fontWeight="500">
          93.9%
        </text>
        <Note x={434} y={158} size={6} minor>
          threshold →
        </Note>
        <Note x={566} y={158} size={6} anchor="end" minor>
          cost / savings
        </Note>
      </g>

      <Panel x={424} y={168} w={152} h={80} label="SHAP / TOP DRIVERS" />
      <g>
        <line x1={500} y1={192} x2={500} y2={240} stroke={INK} strokeOpacity="0.15" />
        {SHAP.map(([label, value], index) => (
          <g key={label}>
            <Note x={432} y={200 + index * 10} size={6.2}>
              {label}
            </Note>
            <rect
              x={value >= 0 ? 500 : 500 + value * 90}
              y={194 + index * 10}
              width={Math.abs(value) * 90}
              height={4}
              fill={value > 0 ? ACCENT : INK}
              fillOpacity={value > 0 ? 0.8 : 0.3}
            />
            <Note x={568} y={200 + index * 10} size={5.8} anchor="end" fill={value > 0 ? ACCENT : MUTED}>
              {value > 0 ? '+' : ''}
              {value.toFixed(2)}
            </Note>
          </g>
        ))}
      </g>

      <Panel x={24} y={258} w={552} h={94} label="DECISION LEDGER / RING 14" />
      <g>
        {['merchant', 'score', 'ring', 'action', 'outcome'].map((label, index) => (
          <Note key={label} x={[36, 170, 228, 306, 382][index]} y={288} size={6} minor>
            {label}
          </Note>
        ))}
        {LEDGER.map((row, index) => {
          const y = 304 + index * 13
          return (
            <g key={row[0]}>
              {index === 0 && <rect x={30} y={y - 9} width={432} height={12} fill={ACCENT} fillOpacity="0.05" />}
              <Note x={36} y={y} size={6.6} fill={index === 0 ? ACCENT : INK}>
                {row[0]}
              </Note>
              <Note x={170} y={y} size={6.6}>
                {row[1]}
              </Note>
              <Note x={228} y={y} size={6.6}>
                {row[2]}
              </Note>
              <Note x={306} y={y} size={6.6} fill={row[3] === 'block' ? ACCENT : MUTED}>
                {row[3]}
              </Note>
              <Note x={382} y={y} size={6.6}>
                {row[4]}
              </Note>
            </g>
          )
        })}
        <Note x={480} y={304} size={6.2} minor>
          inference
        </Note>
        <Note x={480} y={316} size={7} fill={ACCENT}>
          &lt;100 ms
        </Note>
        <Note x={480} y={330} size={6.2} minor>
          target
        </Note>
        <line x1={466} y1={288} x2={466} y2={344} stroke={INK} strokeOpacity="0.14" />
      </g>
    </g>
  )
}
