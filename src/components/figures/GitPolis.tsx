import { ACCENT, INK, MUTED, Note, Panel, Rule, Sparkline } from './parts'

const ORIGIN = { x: 208, y: 240 }
const UX = { x: 12, y: 6 }
const UY = { x: -12, y: 6 }
const HALF = 0.4

const at = (gx: number, gy: number) => ({
  x: ORIGIN.x + gx * UX.x + gy * UY.x,
  y: ORIGIN.y + gx * UX.y + gy * UY.y,
})

interface BuildingSpec {
  gx: number
  gy: number
  height: number
  accent?: boolean
  antenna?: boolean
}

const BUILDINGS: BuildingSpec[] = [
  { gx: 1, gy: 1, height: 42 },
  { gx: 2, gy: 1, height: 58, antenna: true },
  { gx: 3, gy: 1, height: 30 },
  { gx: 4, gy: 1, height: 72 },
  { gx: 5, gy: 1, height: 46 },
  { gx: 6, gy: 1, height: 24 },
  { gx: 1, gy: 2, height: 66 },
  { gx: 2, gy: 2, height: 88, accent: true, antenna: true },
  { gx: 3, gy: 2, height: 52 },
  { gx: 4, gy: 2, height: 36 },
  { gx: 5, gy: 2, height: 60 },
  { gx: 6, gy: 2, height: 40 },
  { gx: 1, gy: 3, height: 28 },
  { gx: 2, gy: 3, height: 74 },
  { gx: 3, gy: 3, height: 48 },
  { gx: 4, gy: 3, height: 64 },
  { gx: 5, gy: 3, height: 32 },
  { gx: 6, gy: 3, height: 54 },
  { gx: 1, gy: 4, height: 38 },
  { gx: 2, gy: 4, height: 50 },
  { gx: 3, gy: 4, height: 80, accent: true },
  { gx: 4, gy: 4, height: 44 },
  { gx: 5, gy: 4, height: 26 },
  { gx: 6, gy: 4, height: 58 },
  { gx: 2, gy: 5, height: 34 },
  { gx: 3, gy: 5, height: 62, antenna: true },
  { gx: 4, gy: 5, height: 48 },
  { gx: 5, gy: 5, height: 70 },
  { gx: 3, gy: 6, height: 40 },
  { gx: 4, gy: 6, height: 56 },
  { gx: 5, gy: 6, height: 30 },
]

const SORTED = [...BUILDINGS].sort((a, b) => a.gx + a.gy - (b.gx + b.gy))
const ACTIVITY = [12, 16, 14, 22, 18, 26, 21, 30, 24, 34, 29, 38, 31, 42, 37, 46]

const LANGUAGES = [
  { label: 'TypeScript', share: 0.46, accent: true },
  { label: 'Python', share: 0.22 },
  { label: 'JavaScript', share: 0.14 },
  { label: 'Rust', share: 0.1 },
  { label: 'Other', share: 0.08 },
]

function Building({ spec }: { spec: BuildingSpec }) {
  const base = at(spec.gx, spec.gy)
  const h = spec.height
  const A = { x: base.x, y: base.y - UX.y * HALF - UY.y * HALF }
  const B = { x: base.x + UX.x * HALF - UY.x * HALF, y: base.y }
  const C = { x: base.x, y: base.y + UX.y * HALF + UY.y * HALF }
  const D = { x: base.x - UX.x * HALF + UY.x * HALF, y: base.y }
  const lift = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - h })
  const A2 = lift(A)
  const B2 = lift(B)
  const C2 = lift(C)
  const D2 = lift(D)
  const color = spec.accent ? ACCENT : INK

  return (
    <g>
      <polygon
        points={`${D2.x},${D2.y} ${C2.x},${C2.y} ${C.x},${C.y} ${D.x},${D.y}`}
        fill={color}
        fillOpacity={spec.accent ? 0.24 : 0.1}
      />
      <polygon
        points={`${C2.x},${C2.y} ${B2.x},${B2.y} ${B.x},${B.y} ${C.x},${C.y}`}
        fill={color}
        fillOpacity={spec.accent ? 0.38 : 0.18}
      />
      {!spec.accent && (
        <polygon
          points={`${D2.x},${D2.y} ${C2.x},${C2.y} ${C.x},${C.y} ${D.x},${D.y}`}
          fill="url(#fig-hatch-ink)"
        />
      )}
      <polygon
        points={`${A2.x},${A2.y} ${B2.x},${B2.y} ${C2.x},${C2.y} ${D2.x},${D2.y}`}
        fill={color}
        fillOpacity={spec.accent ? 0.92 : 0.26}
        stroke={color}
        strokeOpacity={spec.accent ? 1 : 0.45}
        strokeWidth="0.7"
      />

      {h > 30 &&
        [0.28, 0.5, 0.72].map((t) => {
          const y = C2.y + (C.y - C2.y) * t
          return (
            <g key={t}>
              <line x1={C2.x + 1.6} y1={y} x2={C2.x + 7.4} y2={y} stroke={INK} strokeOpacity="0.28" strokeWidth="0.8" />
              <line x1={D2.x + 1.6} y1={y} x2={D2.x + 7.4} y2={y} stroke={INK} strokeOpacity="0.2" strokeWidth="0.8" />
            </g>
          )
        })}

      {spec.antenna && (
        <g stroke={spec.accent ? ACCENT : INK} strokeOpacity="0.65" strokeWidth="0.9">
          <line x1={(A2.x + B2.x + C2.x + D2.x) / 4} y1={(A2.y + B2.y + C2.y + D2.y) / 4} x2={(A2.x + B2.x + C2.x + D2.x) / 4} y2={A2.y - 14} />
          <circle cx={(A2.x + B2.x + C2.x + D2.x) / 4} cy={A2.y - 15} r="1.8" fill={spec.accent ? ACCENT : INK} fillOpacity="0.7" />
        </g>
      )}
    </g>
  )
}

export default function GitPolis() {
  const ring = 2 * Math.PI * 25
  let offset = 0

  return (
    <g>
      <text x="24" y="60" fill={INK} fontFamily="var(--font-display-stack)" fontSize="21" fontWeight="600" letterSpacing="-0.04em">
        GITPOLIS
      </text>
      <Note x={24} y={78} size={7.6} minor>
        PROCEDURAL MUNICIPALITY / GITHUB PROFILE
      </Note>
      <Note x={24} y={98} size={8.4} fill={INK} opacity={0.85}>
        42 repos · 1,284 commits · seed 8812
      </Note>
      <Sparkline values={ACTIVITY} x={252} y={46} w={140} h={30} accent fill />
      <Note x={252} y={88} size={6.8} minor>
        52 weeks
      </Note>
      <Note x={406} y={62} size={7.2} anchor="end">
        ★ 318
      </Note>
      <Note x={406} y={74} size={7.2} anchor="end">
        forks 41
      </Note>

      <g>
        {Array.from({ length: 12 * 8 }, (_, index) => {
          const gx = index % 12
          const gy = Math.floor(index / 12)
          const p = at(gx, gy)
          const points = [
            `${p.x},${p.y - 2.4}`,
            `${p.x + 4.8},${p.y}`,
            `${p.x},${p.y + 2.4}`,
            `${p.x - 4.8},${p.y}`,
          ].join(' ')
          return <polygon key={index} points={points} fill="none" stroke={INK} strokeOpacity="0.09" strokeWidth="0.6" />
        })}
        <g stroke={ACCENT} strokeOpacity="0.5" strokeWidth="1" strokeDasharray="3 5">
          <line x1={at(0, 4.7).x} y1={at(0, 4.7).y} x2={at(9, 4.7).x} y2={at(9, 4.7).y} />
          <line x1={at(6.7, 0).x} y1={at(6.7, 0).y} x2={at(6.7, 7).x} y2={at(6.7, 7).y} />
          <circle cx={at(4.2, 4.7).x} cy={at(4.2, 4.7).y} r="2" fill={ACCENT} />
          <circle cx={at(6.7, 2.6).x} cy={at(6.7, 2.6).y} r="1.6" fill={ACCENT} fillOpacity="0.7" />
        </g>
        {SORTED.map((spec) => (
          <Building key={`${spec.gx}-${spec.gy}`} spec={spec} />
        ))}
      </g>

      <Panel x={24} y={112} w={168} h={78} label="DISTRICTS / REPOS" />
      <g>
        {[
          ['core', 18, true],
          ['docks', 14, false],
          ['ridge', 10, false],
        ].map(([label, count, accent], index) => (
          <g key={String(label)}>
            <circle cx={36} cy={145 + index * 16} r="2" fill={accent ? ACCENT : INK} fillOpacity={accent ? 1 : 0.45} />
            <Note x={44} y={148 + index * 16} size={6.8}>
              {label}
            </Note>
            <Note x={184} y={148 + index * 16} size={6.8} anchor="end">
              {count}
            </Note>
          </g>
        ))}
      </g>

      <g>
        <Note x={252} y={106} size={6.4} minor>
          repos → districts · commits → height
        </Note>
        <Note x={288} y={152} size={6.8} fill={MUTED}>
          DOCKS
        </Note>
        <line x1={286} y1={158} x2={270} y2={182} stroke={INK} strokeOpacity="0.3" strokeWidth="0.7" />
        <Note x={330} y={288} size={6.8} fill={MUTED}>
          RIDGE
        </Note>
        <line x1={330} y1={282} x2={300} y2={262} stroke={INK} strokeOpacity="0.3" strokeWidth="0.7" />
      </g>

      <g transform="translate(388 318)">
        <circle cx="0" cy="0" r="17" fill="none" stroke={INK} strokeOpacity="0.15" />
        <path d="M0 -17 L4 3 L0 0 L-4 3 Z" fill={ACCENT} fillOpacity="0.9" />
        <Note x={0} y={-22} size={6.4} anchor="middle">
          N
        </Note>
      </g>

      <g>
        <line x1="24" y1="346" x2="118" y2="346" stroke={INK} strokeOpacity="0.3" />
        <line x1="24" y1="342" x2="24" y2="350" stroke={INK} strokeOpacity="0.3" />
        <line x1="118" y1="342" x2="118" y2="350" stroke={INK} strokeOpacity="0.3" />
        <Note x={71} y={340} size={6.4} anchor="middle" minor>
          50 commits
        </Note>
      </g>

      <Panel x={424} y={38} w={152} h={108} label="PROFILE / SEED 8812" />
      {[
        ['repos', 0.42, '42'],
        ['commits', 0.84, '1,284'],
        ['stars', 0.62, '318'],
        ['followers', 0.35, '96'],
      ].map(([label, ratio, value], index) => (
        <g key={String(label)}>
          <Note x={432} y={70 + index * 16} size={7.6}>
            {label}
          </Note>
          <rect x={478} y={64 + index * 16} width={64} height={4} fill={INK} fillOpacity="0.09" />
          <rect
            x={478}
            y={64 + index * 16}
            width={64 * Number(ratio)}
            height={4}
            fill={index === 1 ? ACCENT : INK}
            fillOpacity={index === 1 ? 0.9 : 0.42}
          />
          <Note x={568} y={70 + index * 16} size={7} anchor="end">
            {value}
          </Note>
        </g>
      ))}
      <Note x={432} y={138} size={6.2} minor>
        deterministic · no stored render
      </Note>

      <Panel x={424} y={156} w={152} h={116} label="LANGUAGE MIX" />
      <g transform="translate(466 214)">
        {LANGUAGES.map((language) => {
          const length = language.share * ring
          const dash = `${length} ${ring - length}`
          const element = (
            <circle
              key={language.label}
              cx="0"
              cy="0"
              r="25"
              fill="none"
              stroke={language.accent ? ACCENT : INK}
              strokeOpacity={language.accent ? 1 : 0.32}
              strokeWidth="11"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90)"
            />
          )
          offset += length
          return element
        })}
        <circle cx="0" cy="0" r="17" fill="var(--surface)" />
        <text x="0" y="3" fill={INK} fontFamily="var(--font-data-stack)" fontSize="9" textAnchor="middle" fontWeight="500">
          TS 46
        </text>
      </g>
      {LANGUAGES.map((language, index) => (
        <g key={language.label}>
          <rect
            x={506}
            y={186 + index * 12}
            width={6}
            height={6}
            fill={language.accent ? ACCENT : INK}
            fillOpacity={language.accent ? 1 : 0.35}
          />
          <Note x={515} y={192 + index * 12} size={6}>
            {language.label}
          </Note>
          <Note x={568} y={192 + index * 12} size={6} anchor="end">
            {Math.round(language.share * 100)}%
          </Note>
        </g>
      ))}
      <Note x={432} y={258} size={6.6} minor>
        commits → building height
      </Note>

      <Panel x={424} y={280} w={152} h={72} label="DETERMINISM" />
      <Note x={432} y={308} size={7.2} fill={INK} opacity={0.85}>
        sha 9f3c72…d1
      </Note>
      <line x1={432} y1={318} x2={568} y2={318} stroke={INK} strokeOpacity="0.12" />
      <Note x={432} y={330} size={6.8}>
        same profile → same city
      </Note>
      <g>
        {['THREE.JS', 'VERCEL', 'GEMINI'].map((label, index) => (
          <g key={label}>
            <rect x={432 + index * 43} y={336} width={39} height={11} fill="none" stroke={INK} strokeOpacity="0.22" />
            <Note x={451.5 + index * 43} y={344} size={5.6} anchor="middle">
              {label}
            </Note>
          </g>
        ))}
      </g>

      <Rule x1={24} y1={108} x2={406} y2={108} opacity={0.14} />
      <Note x={406} y={348} size={6.4} anchor="end" minor>
        12 × 8 lots
      </Note>
    </g>
  )
}
