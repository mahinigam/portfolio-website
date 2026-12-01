import {
  ACCENT,
  Arrow,
  Bars,
  Hatch,
  INK,
  MUTED,
  Note,
  Panel,
  Rule,
  Sparkline,
  makeRng,
} from './parts'

const CLUSTERS = [
  { id: 'ui', label: 'UI', cx: 218, cy: 92, rx: 50, ry: 34, n: 5, seed: 11 },
  { id: 'api', label: 'API', cx: 302, cy: 126, rx: 58, ry: 34, n: 6, seed: 23 },
  { id: 'auth', label: 'AUTH', cx: 214, cy: 198, rx: 48, ry: 36, n: 5, seed: 37 },
  { id: 'db', label: 'DB', cx: 348, cy: 208, rx: 52, ry: 38, n: 5, seed: 53 },
  { id: 'parse', label: 'PARSE', cx: 282, cy: 288, rx: 62, ry: 36, n: 5, seed: 71 },
]

const RAND = makeRng(41)
const NODES = CLUSTERS.flatMap((cluster) => {
  return Array.from({ length: cluster.n }, (_, i) => {
    const angle = RAND() * Math.PI * 2
    const radius = Math.sqrt(RAND())
    return {
      cluster: cluster.id,
      x: cluster.cx + Math.cos(angle) * radius * cluster.rx * 0.8,
      y: cluster.cy + Math.sin(angle) * radius * cluster.ry * 0.8,
      r: 2.1 + RAND() * 1.5,
      hub: i === 2,
    }
  })
})

const INDICES = NODES.map((node, index) => ({ ...node, index }))
const OF = (cluster: string) => INDICES.filter((node) => node.cluster === cluster)
const nearest = (a: { x: number; y: number }, pool: { x: number; y: number; index: number }[]) => {
  let best = pool[0]
  let bestDistance = Infinity
  for (const node of pool) {
    const distance = (node.x - a.x) ** 2 + (node.y - a.y) ** 2
    if (distance < bestDistance) {
      bestDistance = distance
      best = node
    }
  }
  return best
}

const EDGES: [number, number][] = []
const ACCENT_EDGES = new Set<string>()

for (const cluster of CLUSTERS) {
  const members = OF(cluster.id)
  members.forEach((node, index) => {
    if (index > 0) EDGES.push([members[index - 1].index, node.index])
    if (index > 1 && index % 2 === 0) EDGES.push([members[index - 2].index, node.index])
  })
}

const trunk: [string, string][] = [
  ['ui', 'api'],
  ['api', 'auth'],
  ['api', 'db'],
  ['auth', 'db'],
  ['db', 'parse'],
  ['api', 'parse'],
  ['auth', 'parse'],
]

for (const [a, b] of trunk) {
  const left = OF(a)
  const right = OF(b)
  const first = nearest(left[1], right)
  EDGES.push([left[1].index, first.index])
  const second = nearest(right[right.length - 2], left)
  EDGES.push([second.index, right[right.length - 2].index])
}

const hub = OF('auth')[2]
const dbNear = nearest(hub, OF('db'))
const parseNear = nearest(dbNear, OF('parse'))
ACCENT_EDGES.add(`${hub.index}-${dbNear.index}`)
ACCENT_EDGES.add(`${dbNear.index}-${parseNear.index}`)
ACCENT_EDGES.add(`${hub.index}-${nearest(hub, OF('api')).index}`)

const TREE: { name: string; depth: number; kind: 'dir' | 'file'; active?: boolean }[] = [
  { name: 'src/', depth: 0, kind: 'dir' },
  { name: 'api/', depth: 1, kind: 'dir' },
  { name: 'session.ts', depth: 2, kind: 'file', active: true },
  { name: 'policy.ts', depth: 2, kind: 'file' },
  { name: 'db/', depth: 1, kind: 'dir' },
  { name: 'schema.sql', depth: 2, kind: 'file' },
  { name: 'ui/', depth: 1, kind: 'dir' },
  { name: 'Graph.tsx', depth: 2, kind: 'file' },
  { name: 'useGraph.ts', depth: 2, kind: 'file' },
  { name: 'worker/', depth: 1, kind: 'dir' },
  { name: 'parse.rs', depth: 2, kind: 'file' },
  { name: 'tests/', depth: 1, kind: 'dir' },
  { name: 'graph.spec.ts', depth: 2, kind: 'file' },
  { name: 'README.md', depth: 1, kind: 'file' },
]

const RISK = [
  ['cycle', 0.82],
  ['fan-in', 0.64],
  ['churn', 0.41],
  ['orphan', 0.33],
  ['dup', 0.12],
] as const

const HISTORY = [
  14, 18, 16, 22, 19, 27, 25, 31, 28, 36, 33, 30, 38, 42, 39, 47, 44, 52, 49, 58, 54, 62, 67, 74,
]

const SEARCH = [
  ['0.94', 'auth/session.ts'],
  ['0.87', 'api/policy.ts'],
  ['0.61', 'db/schema.sql'],
] as const

const LABELS: Record<string, string> = {
  auth: 'session.ts',
  db: 'schema.sql',
  parse: 'parse.rs',
  api: 'policy.ts',
  ui: 'Graph.tsx',
}

function TreeRow({ row, y }: { row: (typeof TREE)[number]; y: number }) {
  const x = 34 + row.depth * 9
  return (
    <g>
      {row.active && <rect x="26" y={y - 8} width="2" height="12" fill={ACCENT} />}
      {row.kind === 'dir' ? (
        <path
          d={`M${x} ${y - 2} h4 l1.5 2 h4.5 v6 h-10 z`}
          fill="none"
          stroke={row.active ? ACCENT : INK}
          strokeOpacity={row.active ? 0.9 : 0.45}
          strokeWidth="0.9"
        />
      ) : (
        <g stroke={row.active ? ACCENT : INK} strokeOpacity={row.active ? 0.9 : 0.42} strokeWidth="0.9">
          <rect x={x} y={y - 3} width="7" height="9" fill="none" />
          <line x1={x + 2} y1={y} x2={x + 5} y2={y} />
          <line x1={x + 2} y1={y + 2.5} x2={x + 5} y2={y + 2.5} />
        </g>
      )}
      <Note x={x + 13} y={y + 1} size={8.1} fill={row.active ? ACCENT : MUTED}>
        {row.name}
      </Note>
    </g>
  )
}

export default function Cartographer() {
  return (
    <g>
      <Panel x={24} y={38} w={128} h={300} label="FILE TREE / src" />
      {TREE.map((row, index) => (
        <TreeRow key={row.name} row={row} y={72 + index * 17} />
      ))}
      <Rule x1={32} y1={310} x2={144} y2={310} opacity={0.15} />
      <Note x={32} y={324} size={6.6} minor>
        files · symbols · imports
      </Note>

      <g>
        <Note x={186} y={50} size={8} minor>
          DEPENDENCY GRAPH / LIVE TRAVERSAL
        </Note>
        <Rule x1={186} y1={56} x2={426} y2={56} opacity={0.18} />
        {CLUSTERS.map((cluster) => (
          <g key={cluster.id}>
            <ellipse
              cx={cluster.cx}
              cy={cluster.cy}
              rx={cluster.rx * 1.18}
              ry={cluster.ry * 1.24}
              fill="none"
              stroke={INK}
              strokeOpacity={0.16}
              strokeDasharray="3 4"
            />
            <Note
              x={cluster.cx - cluster.rx * 1.1}
              y={cluster.cy - cluster.ry * (cluster.id === 'ui' ? 1.05 : cluster.id === 'api' ? 1.7 : 1.32)}
              size={7.4}
              minor
              opacity={0.8}
            >
              {cluster.label}
            </Note>
          </g>
        ))}

        {EDGES.map(([a, b], index) => {
          const left = NODES[a]
          const right = NODES[b]
          const accent = ACCENT_EDGES.has(`${a}-${b}`) || ACCENT_EDGES.has(`${b}-${a}`)
          return (
            <line
              key={index}
              x1={left.x}
              y1={left.y}
              x2={right.x}
              y2={right.y}
              stroke={accent ? ACCENT : INK}
              strokeOpacity={accent ? 0.85 : 0.2}
              strokeWidth={accent ? 1.4 : 0.9}
            />
          )
        })}

        {NODES.map((node, index) => (
          <g key={index}>
            {node.hub && <circle cx={node.x} cy={node.y} r={node.r + 5} fill="none" stroke={ACCENT} strokeOpacity="0.35" />}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.hub ? node.r + 2 : node.r}
              fill={node.hub ? ACCENT : INK}
              fillOpacity={node.hub ? 1 : 0.62}
            />
          </g>
        ))}

        {(['auth', 'api', 'db', 'parse'] as const).map((id) => {
          const node = OF(id)[2]
          const label = LABELS[id]
          const anchor = node.x > 330 ? 'end' : 'start'
          return (
            <g key={id}>
              <line
                x1={node.x + (anchor === 'start' ? 7 : -7)}
                y1={node.y}
                x2={node.x + (anchor === 'start' ? 18 : -18)}
                y2={node.y - 8}
                stroke={INK}
                strokeOpacity="0.3"
                strokeWidth="0.8"
              />
              <Note
                x={node.x + (anchor === 'start' ? 20 : -20)}
                y={node.y - 10}
                size={7.6}
                anchor={anchor}
                fill={id === 'auth' ? ACCENT : MUTED}
              >
                {label}
              </Note>
            </g>
          )
        })}

        <Hatch x={176} y={244} w={74} h={52} tone="accent" />
        <rect x={176} y={244} width={74} height={52} fill="none" stroke={ACCENT} strokeOpacity="0.5" />
        <Note x={213} y={290} size={7.2} anchor="middle" fill={ACCENT}>
          traversal
        </Note>
        <Arrow x1={252} y1={266} x2={286} y2={266} accent opacity={0.8} />
        <Note x={270} y={258} size={7} anchor="middle" fill={ACCENT}>
          query
        </Note>
      </g>

      <Panel x={444} y={38} w={132} h={92} label="RISK SCORE" />
      {RISK.map(([label, value], index) => (
        <g key={label}>
          <Note x={452} y={72 + index * 11} size={7.6}>
            {label}
          </Note>
          <rect x={494} y={65 + index * 11} width={54} height={5} fill={INK} fillOpacity="0.09" />
          <rect
            x={494}
            y={65 + index * 11}
            width={54 * value}
            height={5}
            fill={index === 0 ? ACCENT : INK}
            fillOpacity={index === 0 ? 0.9 : 0.4}
          />
          <Note x={570} y={72 + index * 11} size={7.4} anchor="end">
            {value.toFixed(2)}
          </Note>
        </g>
      ))}

      <Panel x={444} y={142} w={132} h={86} label="HISTORY / 500" />
      <Rule x1={452} y1={188} x2={568} y2={188} opacity={0.15} />
      <Sparkline values={HISTORY} x={452} y={164} w={116} h={34} accent fill />
      <Note x={452} y={204} size={6.8} minor>
        wk 01
      </Note>
      <Note x={568} y={204} size={6.8} anchor="end" minor>
        wk 72
      </Note>
      <Note x={452} y={220} size={7.2} fill={ACCENT}>
        ↑ 500 commits indexed
      </Note>

      <Panel x={444} y={240} w={132} h={98} label="VECTOR SEARCH" />
      <rect x={452} y={266} width={116} height={13} fill={INK} fillOpacity="0.05" stroke={INK} strokeOpacity="0.2" />
      <Note x={457} y={276} size={7.2} fill={INK} opacity={0.9}>
        MATCH (f:File)-[:IMPORTS]
      </Note>
      {SEARCH.map(([score, name], index) => (
        <g key={name}>
          <Note x={452} y={296 + index * 13} size={7.2} fill={index === 0 ? ACCENT : MUTED}>
            {score}
          </Note>
          <Note x={476} y={296 + index * 13} size={7.2}>
            {name}
          </Note>
          <rect x={548} y={289 + index * 13} width={20} height={3} fill={INK} fillOpacity="0.1" />
          <rect x={548} y={289 + index * 13} width={20 * Number(score)} height={3} fill={ACCENT} fillOpacity={0.75} />
        </g>
      ))}

      <g>
        <circle cx={28} cy={347} r="2.4" fill={INK} fillOpacity="0.75" />
        <Note x={34} y={350} size={6.4} minor>
          symbol
        </Note>
        <line x1={68} y1={347} x2={78} y2={347} stroke={INK} strokeOpacity="0.5" strokeWidth="1.2" />
        <Note x={82} y={350} size={6.4} minor>
          import
        </Note>
        <circle cx={120} cy={347} r="2.4" fill={ACCENT} />
        <Note x={126} y={350} size={6.4} minor>
          traversal
        </Note>
        <path d="M176 347 L180 343 L184 347 L180 351 Z" fill={INK} fillOpacity="0.6" />
        <Note x={189} y={350} size={6.4} minor>
          vector hit
        </Note>
      </g>
      <Note x={446} y={356} size={7.4} anchor="end" minor>
        Tree-sitter → Neo4j · 2-tier AI
      </Note>
      <Bars values={[3, 5, 4, 8, 6, 11, 9, 14, 12, 17, 15, 19]} x={452} y={332} w={58} h={12} accentIndex={11} opacity={0.25} />
      <Note x={520} y={344} size={7} fill={ACCENT}>
        +38%
      </Note>
    </g>
  )
}
