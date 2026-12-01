import { ACCENT, Arrow, Cylinder, Hatch, INK, MUTED, Note, Panel, Rule, makeRng } from './parts'

interface Pixel {
  shade: number
  sun: boolean
}

function scene(cols: number, rows: number, seed: number): Pixel[] {
  const jitter = makeRng(seed)
  return Array.from({ length: cols * rows }, (_, index) => {
    const x = index % cols
    const y = Math.floor(index / cols)
    const nx = x / (cols - 1)
    const ny = y / (rows - 1)
    const sun = Math.hypot(nx - 0.7, ny - 0.28) < 0.14
    const farRidge = 0.54 + Math.sin(nx * Math.PI * 1.7 + 0.8) * 0.07 + Math.sin(nx * 5.4) * 0.016
    const nearRidge = 0.67 + Math.sin(nx * Math.PI * 2.1 + 2.2) * 0.055
    let shade = 0.06 + ny * 0.06
    if (ny > farRidge) shade = 0.14 + (ny - farRidge) * 0.34
    if (ny > nearRidge) shade = 0.24 + (ny - nearRidge) * 0.42
    if (ny > 0.9) shade = 0.08 + Math.abs(Math.sin(nx * 18)) * 0.2
    return { shade: shade + jitter() * 0.03, sun }
  })
}

const INPUT = scene(14, 14, 13)
const OUTPUT = scene(26, 18, 29)
const LOUPE = scene(5, 5, 61)

const BUDGET = [
  { label: 'load', seconds: 4, shade: 0.2 },
  { label: 'tiles ×9', seconds: 22, shade: 0.45 },
  { label: 'merge', seconds: 3, shade: 0.75 },
]

const ROUTE = [
  ['WebGPU', 'primary', '~1.8s', true],
  ['WASM', 'fallback', '~6.2s', false],
  ['SERVER', 'fallback', '~4.0s', false],
] as const

export default function FourXL() {
  return (
    <g>
      <Panel x={24} y={38} w={152} h={212} label="INPUT / 256²" />
      <g>
        {INPUT.map((pixel, index) => {
          const x = index % 14
          const y = Math.floor(index / 14)
          return (
            <rect
              key={index}
              x={40 + x * 8.4}
              y={64 + y * 8.4}
              width={7.8}
              height={7.8}
              fill={pixel.sun ? ACCENT : INK}
              fillOpacity={pixel.sun ? 0.9 : 0.05 + pixel.shade * 0.9}
            />
          )
        })}
        <rect x={40} y={64} width={117.6} height={117.6} fill="none" stroke={INK} strokeOpacity="0.25" />
        <Note x={40} y={196} size={6.2} minor>
          RGB · 256 × 256 · 1×
        </Note>
        <Note x={40} y={208} size={6.2} fill={ACCENT}>
          landscape test plate
        </Note>
        <Note x={40} y={222} size={6.2} minor>
          max 1024² input
        </Note>
        <Note x={40} y={236} size={6.2} minor>
          client-side only
        </Note>
      </g>

      <Panel x={188} y={38} w={124} h={130} label="TILE / 192 + 16" />
      <g>
        {Array.from({ length: 9 }, (_, index) => {
          const col = index % 3
          const row = Math.floor(index / 3)
          return (
            <g key={index}>
              <rect
                x={200 + col * 33}
                y={64 + row * 30}
                width={31}
                height={28}
                fill={index === 4 ? ACCENT : INK}
                fillOpacity={index === 4 ? 0.12 : 0.05}
                stroke={INK}
                strokeOpacity="0.28"
              />
              <rect
                x={202 + col * 33}
                y={66 + row * 30}
                width={27}
                height={24}
                fill="none"
                stroke={index === 4 ? ACCENT : INK}
                strokeOpacity={index === 4 ? 0.7 : 0.18}
                strokeDasharray="2 2"
              />
              <Note x={215.5 + col * 33} y={82 + row * 30} size={5.6} anchor="middle">
                {index + 1}
              </Note>
            </g>
          )
        })}
        <Note x={200} y={158} size={6.2} minor>
          9 tiles · 16px overlap
        </Note>
      </g>

      <Panel x={188} y={180} w={124} h={70} label="ROUTE / CAPABILITY" />
      <g>
        {ROUTE.map(([label, role, time, active], index) => (
          <g key={label}>
            <circle cx={198} cy={204 + index * 14} r="2" fill={active ? ACCENT : INK} fillOpacity={active ? 1 : 0.35} />
            <Note x={206} y={207 + index * 14} size={6.8} fill={active ? ACCENT : MUTED}>
              {label}
            </Note>
            <Note x={248} y={207 + index * 14} size={5.8} minor>
              {role}
            </Note>
            <Note x={306} y={207 + index * 14} size={5.8} anchor="end">
              {time}
            </Note>
          </g>
        ))}
      </g>

      <Panel x={324} y={38} w={252} h={212} label="OUTPUT / 1024²" />
      <g>
        {OUTPUT.map((pixel, index) => {
          const x = index % 26
          const y = Math.floor(index / 26)
          return (
            <rect
              key={index}
              x={336 + x * 7}
              y={64 + y * 7}
              width={6.6}
              height={6.6}
              fill={pixel.sun ? ACCENT : INK}
              fillOpacity={pixel.sun ? 0.88 : 0.04 + pixel.shade * 0.92}
            />
          )
        })}
        <rect x={336} y={64} width={182} height={126} fill="none" stroke={INK} strokeOpacity="0.25" />
        <line x1={336} y1={198} x2={336} y2={204} stroke={INK} strokeOpacity="0.4" />
        <line x1={518} y1={198} x2={518} y2={204} stroke={INK} strokeOpacity="0.4" />
        <line x1={336} y1={201} x2={518} y2={201} stroke={INK} strokeOpacity="0.25" />
        <Note x={427} y={212} size={6.2} anchor="middle" minor>
          4× · tile merge · no seams
        </Note>

        <circle cx={548} cy={144} r={25} fill="var(--surface)" stroke={ACCENT} strokeOpacity="0.6" />
        {LOUPE.map((pixel, index) => {
          const x = index % 5
          const y = Math.floor(index / 5)
          return (
            <rect
              key={index}
              x={534 + x * 5.6}
              y={132 + y * 5.6}
              width={5.2}
              height={5.2}
              fill={pixel.sun ? ACCENT : INK}
              fillOpacity={pixel.sun ? 0.9 : 0.05 + pixel.shade * 0.9}
            />
          )
        })}
        <Note x={548} y={172} size={5.8} anchor="middle" fill={ACCENT}>
          detail 4×
        </Note>

        <Note x={336} y={232} size={6.2} minor>
          WebGPU / WASM · server fallback
        </Note>
        <Note x={568} y={232} size={6.2} anchor="end" fill={ACCENT}>
          60s timeout
        </Note>
      </g>

      <Panel x={24} y={262} w={190} h={90} label="TIME BUDGET / 60s" />
      <g>
        <rect x={36} y={288} width={164} height={12} fill={INK} fillOpacity="0.06" stroke={INK} strokeOpacity="0.18" />
        {(() => {
          let cursor = 36
          return BUDGET.map((segment) => {
            const width = (segment.seconds / 60) * 164
            const element = (
              <g key={segment.label}>
                <rect x={cursor} y={288} width={width} height={12} fill={ACCENT} fillOpacity={segment.shade} />
                <line x1={cursor} y1={288} x2={cursor} y2={300} stroke={INK} strokeOpacity="0.25" />
              </g>
            )
            cursor += width
            return element
          })
        })()}
        <line x1={200} y1={284} x2={200} y2={304} stroke={ACCENT} strokeOpacity="0.6" strokeDasharray="2 2" />
        {[0, 15, 30, 45, 60].map((tick) => (
          <g key={tick}>
            <line x1={36 + (tick / 60) * 164} y1={304} x2={36 + (tick / 60) * 164} y2={308} stroke={INK} strokeOpacity="0.3" />
            <Note x={36 + (tick / 60) * 164} y={318} size={5.8} anchor="middle" minor>
              {tick}s
            </Note>
          </g>
        ))}
        <Note x={36} y={334} size={6.2}>
          load 4s · infer 22s · merge 3s
        </Note>
        <Note x={36} y={346} size={6.2} fill={ACCENT}>
          budget 29s / 60s
        </Note>
      </g>

      <Panel x={226} y={262} w={148} h={90} label="MODEL CACHE" />
      <g>
        <Cylinder x={240} y={292} w={30} h={30} accent />
        <Hatch x={240} y={292} w={30} h={15} tone="accent" />
        <Note x={282} y={292} size={6.8}>
          Real-ESRGAN
        </Note>
        <Note x={282} y={304} size={6.2} minor>
          ONNX · fp16
        </Note>
        <Note x={282} y={316} size={6.2}>
          ~46 MB
        </Note>
        <Note x={282} y={328} size={6.2} fill={ACCENT}>
          cached after 1st run
        </Note>
        <Note x={240} y={340} size={5.8} minor>
          IndexedDB
        </Note>
      </g>

      <Panel x={386} y={262} w={190} h={90} label="PATH / DECISION" />
      <g>
        {([
          ['WebGPU?', 'yes → local', true],
          ['WASM?', 'yes → local', true],
          ['server', 'fallback', false],
        ] as const).map(([check, outcome, hot], index) => (
          <g key={String(check)}>
            <rect x={396} y={284 + index * 20} width={44} height={13} fill={hot ? ACCENT : 'none'} fillOpacity={hot ? 0.12 : 0} stroke={hot ? ACCENT : INK} strokeOpacity={hot ? 0.7 : 0.24} />
            <Note x={418} y={293 + index * 20} size={5.8} anchor="middle" fill={hot ? ACCENT : MUTED}>
              {check}
            </Note>
            <Arrow x1={442} y1={290 + index * 20} x2={458} y2={290 + index * 20} opacity={0.3} accent={hot} />
            <Note x={464} y={293 + index * 20} size={6.2}>
              {outcome}
            </Note>
          </g>
        ))}
        <Rule x1={396} y1={338} x2={566} y2={338} opacity={0.12} />
        <Note x={396} y={348} size={6.2} minor>
          privacy first · image stays local when possible
        </Note>
      </g>
    </g>
  )
}
