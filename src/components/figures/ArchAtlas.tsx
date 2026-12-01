import { ACCENT, Arrow, INK, MUTED, Note, Panel, Rule } from './parts'

interface ServiceProps {
  x: number
  y: number
  label: string
  accent?: boolean
  spof?: boolean
  sub?: string
}

function Service({ x, y, label, accent = false, spof = false, sub }: ServiceProps) {
  return (
    <g>
      <rect
        x={x - 29}
        y={y - 10}
        width={58}
        height={20}
        fill="var(--surface)"
        stroke={spof || accent ? ACCENT : INK}
        strokeOpacity={spof || accent ? 0.8 : 0.38}
        strokeDasharray={spof ? '3 2' : undefined}
      />
      <circle cx={x - 22} cy={y - 4} r="1.8" fill={spof ? ACCENT : INK} fillOpacity={spof ? 1 : 0.4} />
      <Note x={x - 16} y={y + 3} size={7.4} fill={accent ? ACCENT : INK}>
        {label}
      </Note>
      {sub && (
        <Note x={x} y={y + 20} size={6.2} anchor="middle" minor>
          {sub}
        </Note>
      )}
    </g>
  )
}

const RAFT = [
  ['S1', 0.05, 0.42, 0.9],
  ['S2', 0.12, 0.3, 0.5],
  ['S3', 0.3, 0.5, 0.75],
  ['S4', 0.08, 0.62, 0.95],
  ['S5', 0.22, 0.36, 0.6],
]

const LINT = [
  ['L-01', 'cache is a single point of failure', 'HIGH', true],
  ['L-02', 'queue approaching saturation', 'MED', false],
  ['L-03', 'primary has no read replica', 'MED', false],
  ['L-04', 'retry budget is unset', 'LOW', false],
] as const

const LATENCY = [
  ['cache', 4, '4 ms'],
  ['api', 44, '44 ms'],
  ['db', 180, '180 ms'],
] as const

const CURVE = Array.from({ length: 22 }, (_, index) => {
  const t = index / 21
  return { x: 402 + t * 148, y: 140 - Math.pow(t, 1.65) * 68 }
})

export default function ArchAtlas() {
  const curve = CURVE.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ')
  const area = `${curve} L550 140 L402 140 Z`

  return (
    <g>
      <Panel x={24} y={38} w={342} h={210} label="TOPOLOGY / LIVE SIMULATION" />
      <g>
        <Arrow x1={80} y1={86} x2={110} y2={86} opacity={0.35} />
        <Arrow x1={140} y1={82} x2={172} y2={68} opacity={0.35} />
        <Arrow x1={140} y1={90} x2={172} y2={104} opacity={0.35} />
        <Arrow x1={204} y1={64} x2={238} y2={62} opacity={0.35} />
        <Arrow x1={204} y1={70} x2={238} y2={106} opacity={0.35} />
        <Arrow x1={204} y1={108} x2={238} y2={156} opacity={0.35} accent />
        <Arrow x1={204} y1={112} x2={238} y2={112} opacity={0.35} />
        <Arrow x1={238} y1={162} x2={204} y2={188} opacity={0.35} />
        <Arrow x1={204} y1={192} x2={238} y2={116} opacity={0.28} dash="3 3" />
        <Arrow x1={146} y1={112} x2={112} y2={166} opacity={0.3} dash="3 3" />
        <Arrow x1={204} y1={110} x2={146} y2={160} opacity={0.3} dash="3 3" />
      </g>

      <Service x={50} y={86} label="CLIENT" sub="p99 12ms" />
      <Service x={110} y={86} label="EDGE" />
      <Service x={174} y={64} label="API A" sub="2 replicas" />
      <Service x={174} y={106} label="API B" />
      <Service x={240} y={62} label="CACHE" accent sub="hit 0.94" />
      <Service x={240} y={110} label="PRIMARY" />
      <Service x={240} y={158} label="QUEUE" sub="depth 1.2k" />
      <Service x={174} y={190} label="WORKERS" sub="×4" />
      <Service x={110} y={170} label="SEARCH" sub="150ms" />

      <Note x={232} y={52} size={6.2} fill={ACCENT} anchor="end">
        SPOF
      </Note>
      <Note x={222} y={142} size={6.2} fill={ACCENT}>
        60s
      </Note>
      <line x1={150} y1={64} x2={150} y2={106} stroke={INK} strokeOpacity="0.3" strokeWidth="0.8" />
      <Note x={32} y={210} size={6.4} minor>
        request path
      </Note>
      <Note x={32} y={222} size={6.4} fill={ACCENT}>
        saturation risk
      </Note>
      <Note x={32} y={234} size={6.4} minor>
        async / read path
      </Note>

      <Panel x={378} y={38} w={198} h={118} label="LITTLE'S LAW / QUEUE" />
      <g>
        <Rule x1={402} y1={140} x2={558} y2={140} opacity={0.35} />
        <Rule x1={402} y1={68} x2={402} y2={140} opacity={0.35} />
        {[0.25, 0.5, 0.75].map((t) => (
          <Rule key={t} x1={402 + 148 * t} y1={68} x2={402 + 148 * t} y2={140} opacity={0.09} />
        ))}
        {[0.33, 0.66].map((t) => (
          <Rule key={t} x1={402} y1={68 + 72 * t} x2={558} y2={68 + 72 * t} opacity={0.09} />
        ))}
        <path d={area} fill={ACCENT} fillOpacity="0.06" />
        <path d={curve} fill="none" stroke={INK} strokeOpacity="0.55" strokeWidth="1.2" />
        <line x1={500} y1={94} x2={500} y2={140} stroke={ACCENT} strokeOpacity="0.5" strokeDasharray="3 3" />
        <line x1={402} y1={94} x2={500} y2={94} stroke={ACCENT} strokeOpacity="0.5" strokeDasharray="3 3" />
        <circle cx={500} cy={94} r="3.4" fill={ACCENT} />
        <Note x={506} y={90} size={6.6} fill={ACCENT}>
          operating point
        </Note>
        <Note x={404} y={62} size={7.2}>
          L = λ × W
        </Note>
        <Note x={558} y={152} size={6.6} anchor="end" minor>
          arrival rate λ
        </Note>
        <Note x={396} y={72} size={6.6} anchor="end" minor rotate={-90}>
          queue length L
        </Note>
        <Note x={430} y={132} size={6.4} fill={INK} opacity={0.75}>
          W = 120ms
        </Note>
        <Note x={430} y={122} size={6.4} fill={ACCENT}>
          ρ = 0.82
        </Note>
      </g>

      <Panel x={378} y={164} w={198} h={84} label="RAFT / TERM 07" />
      <g>
        {[0, 1, 2, 3, 4].map((index) => {
          const y = 190 + index * 10
          const row = RAFT[index]
          const end = 414 + (Number(row[3]) * 140)
          return (
            <g key={index}>
              <Note x={386} y={y + 3} size={6.4}>
                {row[0]}
              </Note>
              <line x1={410} y1={y} x2={562} y2={y} stroke={INK} strokeOpacity="0.1" />
              <rect x={414} y={y - 3} width={end - 414} height={6} fill={index === 0 ? ACCENT : INK} fillOpacity={index === 0 ? 0.7 : 0.2} />
              <rect x={414} y={y - 3} width={Number(row[1]) * 140} height={6} fill={INK} fillOpacity="0.45" />
              <line x1={414} y1={y - 4} x2={414} y2={y + 4} stroke={INK} strokeOpacity="0.3" />
            </g>
          )
        })}
        <line x1={536} y1={184} x2={536} y2={228} stroke={ACCENT} strokeOpacity="0.4" strokeDasharray="2 3" />
        <Note x={540} y={188} size={6.2} fill={ACCENT}>
          elected
        </Note>
        <Note x={386} y={244} size={6.2} minor>
          majority 3/5 · no split brain
        </Note>
      </g>

      <Panel x={24} y={260} w={342} h={92} label="ARCHITECTURE LINT / 4 FINDINGS" />
      <g>
        {LINT.map(([id, finding, severity, hot], index) => {
          const y = 290 + index * 15
          return (
            <g key={id}>
              <Note x={32} y={y} size={6.4} fill={hot ? ACCENT : MUTED}>
                {id}
              </Note>
              <Note x={68} y={y} size={7}>
                {finding}
              </Note>
              <rect
                x={324}
                y={y - 7}
                width={30}
                height={9}
                fill={hot ? ACCENT : 'none'}
                fillOpacity={hot ? 0.14 : 0}
                stroke={hot ? ACCENT : INK}
                strokeOpacity={hot ? 0.8 : 0.24}
              />
              <Note x={339} y={y} size={5.6} anchor="middle" fill={hot ? ACCENT : MUTED}>
                {severity}
              </Note>
            </g>
          )
        })}
      </g>

      <Panel x={378} y={260} w={198} h={92} label="LATENCY / P99" />
      <g>
        {LATENCY.map(([label, value, shown], index) => {
          const y = 292 + index * 17
          return (
            <g key={label}>
              <Note x={388} y={y} size={7}>
                {label}
              </Note>
              <rect x={430} y={y - 5} width={126} height={5} fill={INK} fillOpacity="0.08" />
              <rect x={430} y={y - 5} width={(Number(value) / 300) * 126} height={5} fill={index === 2 ? ACCENT : INK} fillOpacity={index === 2 ? 0.85 : 0.4} />
              <Note x={568} y={y} size={6.4} anchor="end" fill={index === 2 ? ACCENT : MUTED}>
                {shown}
              </Note>
            </g>
          )
        })}
        <line x1={430 + (250 / 300) * 126} y1={284} x2={430 + (250 / 300) * 126} y2={342} stroke={ACCENT} strokeOpacity="0.35" strokeDasharray="2 3" />
        <Note x={388} y={346} size={6.2} minor>
          budget 250 ms · headroom 28%
        </Note>
      </g>

    </g>
  )
}
