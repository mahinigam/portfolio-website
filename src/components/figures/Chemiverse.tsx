import {
  ACCENT,
  Arrow,
  Bars,
  DotField,
  INK,
  Legend,
  Note,
  Panel,
  Rule,
  makeRng,
} from './parts'

const HEX = makeRng(19)
const HEX_CELLS: { x: number; y: number }[] = []
for (let row = 0; row < 12; row += 1) {
  for (let col = 0; col < 15; col += 1) {
    if (HEX() < 0.16) continue
    HEX_CELLS.push({ x: 22 + col * 40 + (row % 2) * 20, y: 26 + row * 33 })
  }
}

const ELEMENTS = [
  { symbol: 'H', number: 1, name: 'Hydrogen', col: 0, row: 0 },
  { symbol: 'Na', number: 11, name: 'Sodium', col: 0, row: 2 },
  { symbol: 'C', number: 6, name: 'Carbon', col: 13, row: 1 },
  { symbol: 'O', number: 8, name: 'Oxygen', col: 15, row: 1 },
  { symbol: 'Fe', number: 26, name: 'Iron', col: 7, row: 3 },
] as const

const ORBIT_ELECTRONS = [
  [0.12, 0.42, 0.74],
  [0.28, 0.58, 0.88],
  [0.05, 0.5, 0.71],
]

const TEMPS = ['0', '1000', '2000', '3000', '4000', '5000', '6000']

const REACTION_STATS = [
  ['feasibility', 0.98],
  ['ionic', 0.43],
  ['ΔG', 0.74],
] as const

function hexPath(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 3) * index - Math.PI / 6
    return `${index === 0 ? 'M' : 'L'}${cx + Math.cos(angle) * r} ${cy + Math.sin(angle) * r}`
  }).join(' ') + ' Z'
}

export default function Chemiverse() {
  const center = { x: 298, y: 158 }

  return (
    <g>
      <g fill="none" stroke={INK} strokeOpacity="0.06" strokeWidth="0.8">
        {HEX_CELLS.map((cell, index) => (
          <path key={index} d={hexPath(cell.x, cell.y, 19)} />
        ))}
      </g>
      <DotField x={210} y={58} w={170} h={220} step={11} r={0.8} opacity={0.1} seed={9} skip={0.35} />

      <Panel x={24} y={38} w={172} h={238} label="PERIODIC SYSTEM / 118" />
      <g>
        {Array.from({ length: 18 * 7 }, (_, index) => {
          const col = index % 18
          const row = Math.floor(index / 18)
          const element = ELEMENTS.find((item) => item.col === col && item.row === row)
          const base = (col + row * 3) % 4
          return (
            <rect
              key={index}
              x={31 + col * 8.7}
              y={66 + row * 9.2}
              width={7.4}
              height={7.8}
              fill={element ? ACCENT : INK}
              fillOpacity={element ? 0.9 : 0.06 + base * 0.035}
              stroke={element ? ACCENT : INK}
              strokeOpacity={element ? 1 : 0.16}
              strokeWidth="0.5"
            />
          )
        })}
        {ELEMENTS.map((element) => (
          <Note
            key={element.symbol}
            x={31 + element.col * 8.7 + 3.7}
            y={66 + element.row * 9.2 + 5.4}
            size={5}
            anchor="middle"
            fill="var(--accent-ink)"
          >
            {element.symbol}
          </Note>
        ))}
        <Note x={31} y={140} size={7} minor>
          groups 1–18 · 7 periods
        </Note>
      </g>

      <g>
        {ELEMENTS.slice(0, 4).map((element, index) => (
          <g key={element.symbol}>
            <rect x={31 + index * 40} y={150} width={37} height={46} fill="none" stroke={INK} strokeOpacity={0.22} />
            <Note x={36 + index * 40} y={160} size={6.2}>
              {element.number}
            </Note>
            <Note x={36 + index * 40} y={178} size={14} fill={index === 2 ? ACCENT : INK} weight={500}>
              {element.symbol}
            </Note>
            <Note x={36 + index * 40} y={190} size={6.1}>
              {element.name}
            </Note>
          </g>
        ))}
        <Note x={31} y={212} size={7} minor>
          selected shell
        </Note>
        {REACTION_STATS.map(([label, value], index) => (
          <g key={label}>
            <Note x={31} y={226 + index * 13} size={7.2}>
              {label}
            </Note>
            <rect x={92} y={220 + index * 13} width={70} height={4} fill={INK} fillOpacity="0.09" />
            <rect
              x={92}
              y={220 + index * 13}
              width={70 * value}
              height={4}
              fill={index === 0 ? ACCENT : INK}
              fillOpacity={index === 0 ? 0.9 : 0.45}
            />
            <Note x={167} y={226 + index * 13} size={6.8} anchor="end">
              {value.toFixed(2)}
            </Note>
          </g>
        ))}
      </g>

      <g>
        <Note x={208} y={46} size={8} minor>
          ORBITAL / 2p_z
        </Note>
        <Rule x1={208} y1={52} x2={396} y2={52} opacity={0.18} />
        {[32, 64, 96].map((radius) => (
          <circle
            key={radius}
            cx={center.x}
            cy={center.y}
            r={radius}
            fill="none"
            stroke={INK}
            strokeOpacity={0.1}
            strokeDasharray="2 5"
          />
        ))}
        {[0, 60, 120].map((rotation) => (
          <ellipse
            key={rotation}
            cx={center.x}
            cy={center.y}
            rx="104"
            ry="37"
            fill="none"
            stroke={INK}
            strokeOpacity="0.26"
            strokeWidth="1"
            transform={`rotate(${rotation} ${center.x} ${center.y})`}
          />
        ))}

        <path
          d="M298 152 C270 122 274 80 298 58 C322 80 326 122 298 152 Z"
          fill={ACCENT}
          fillOpacity="0.07"
          stroke={ACCENT}
          strokeOpacity="0.35"
        />
        <path
          d="M298 164 C270 194 274 236 298 258 C322 236 326 194 298 164 Z"
          fill={ACCENT}
          fillOpacity="0.07"
          stroke={ACCENT}
          strokeOpacity="0.35"
        />
        <line x1={298} y1={152} x2={298} y2={164} stroke={ACCENT} strokeOpacity="0.5" strokeDasharray="2 2" />

        {ORBIT_ELECTRONS.flatMap((angles, orbit) =>
          angles.map((t, index) => {
            const angle = t * Math.PI * 2 + orbit * 0.4
            const rx = 104
            const ry = 37
            const rot = (orbit * 60 * Math.PI) / 180
            const x = center.x + Math.cos(angle) * rx * Math.cos(rot) - Math.sin(angle) * ry * Math.sin(rot)
            const y = center.y + Math.cos(angle) * rx * Math.sin(rot) + Math.sin(angle) * ry * Math.cos(rot)
            return <circle key={`${orbit}-${index}`} cx={x} cy={y} r="2.6" fill={INK} fillOpacity="0.7" />
          }),
        )}

        <circle cx={center.x} cy={center.y} r="13" fill="none" stroke={INK} strokeOpacity="0.3" />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (Math.PI / 4) * index
          return (
            <circle
              key={index}
              cx={center.x + Math.cos(angle) * 6}
              cy={center.y + Math.sin(angle) * 6}
              r="2.8"
              fill={index % 3 === 0 ? ACCENT : INK}
              fillOpacity={index % 3 === 0 ? 0.95 : 0.55}
            />
          )
        })}
        <circle cx={center.x} cy={center.y} r="2.4" fill={ACCENT} />

        <g>
          <Note x={368} y={64} size={6.6} fill={ACCENT}>
            lobe
          </Note>
          <Note x={368} y={74} size={6.6} fill={ACCENT}>
            occupancy
          </Note>
          <Note x={368} y={84} size={6.6} fill={ACCENT}>
            0.72
          </Note>
          <line x1={366} y1={87} x2={326} y2={104} stroke={ACCENT} strokeOpacity="0.5" strokeWidth="0.8" />
        </g>
        <Note x={208} y={288} size={8} fill={INK} opacity={0.85}>
          CH₄
        </Note>
        <Note x={236} y={288} size={8}>
          sp³ · 109.5° · non-polar
        </Note>
        <Note x={208} y={300} size={7.2} minor>
          1s² 2s² 2p² · Z = 6
        </Note>
      </g>

      <Panel x={408} y={38} w={168} h={150} label="THERMAL STATE / 0–6000 K" />
      <g>
        {Array.from({ length: 12 }, (_, index) => {
          const fromBottom = index
          return (
            <rect
              key={index}
              x={418}
              y={158 - index * 7.4}
              width={54}
              height={7}
              fill={INK}
              fillOpacity={0.05 + fromBottom * 0.022}
              stroke={INK}
              strokeOpacity="0.12"
              strokeWidth="0.5"
            />
          )
        })}
        {TEMPS.map((temp, index) => (
          <g key={temp}>
            <Rule x1={472} y1={158 - (index / 6) * 88} x2={478} y2={158 - (index / 6) * 88} opacity={0.4} />
            <Note x={482} y={161 - (index / 6) * 88} size={6.8}>
              {temp}
            </Note>
          </g>
        ))}
        <line x1={414} y1={153} x2={562} y2={153} stroke={ACCENT} strokeWidth="1.2" />
        <circle cx={414} cy={153} r="2.4" fill={ACCENT} />
        <Note x={418} y={148} size={7.2} fill={ACCENT}>
          298 K
        </Note>
        <Note x={526} y={150} size={6.6} anchor="end" fill={ACCENT}>
          solid
        </Note>
        <Note x={526} y={128} size={6.6} anchor="end">
          liquid
        </Note>
        <Note x={526} y={102} size={6.6} anchor="end">
          gas
        </Note>
        <Note x={526} y={76} size={6.6} anchor="end">
          plasma
        </Note>
        <Note x={418} y={176} size={6.8} minor>
          0 K → 6000 K · 12 states
        </Note>
      </g>

      <Panel x={408} y={198} w={168} h={102} label="VSEPR / AX4" />
      <g>
        {(() => {
          const apex = { x: 492, y: 224 }
          const base = [
            { x: 462, y: 266 },
            { x: 522, y: 266 },
            { x: 492, y: 288 },
          ]
          const core = { x: 492, y: 258 }
          const vertices = [apex, ...base]
          const edges = [
            [0, 1],
            [0, 2],
            [0, 3],
            [1, 2],
            [2, 3],
            [1, 3],
          ]
          return (
            <>
              {edges.map(([a, b], index) => (
                <line
                  key={index}
                  x1={vertices[a].x}
                  y1={vertices[a].y}
                  x2={vertices[b].x}
                  y2={vertices[b].y}
                  stroke={INK}
                  strokeOpacity="0.3"
                  strokeWidth="1"
                  strokeDasharray={index > 2 ? '3 3' : undefined}
                />
              ))}
              {vertices.map((vertex, index) => (
                <circle key={index} cx={vertex.x} cy={vertex.y} r={index === 0 ? 5 : 4} fill={INK} fillOpacity="0.5" />
              ))}
              <circle cx={core.x} cy={core.y} r="5.5" fill={ACCENT} />
              <path d="M462 266 A34 34 0 0 0 492 288" fill="none" stroke={ACCENT} strokeOpacity="0.7" strokeDasharray="2 2" />
              <Note x={504} y={244} size={6.8} fill={ACCENT}>
                109.5°
              </Note>
              <Note x={492} y={294} size={6.8} anchor="middle" minor>
                tetrahedral
              </Note>
            </>
          )
        })()}
      </g>

      <g>
        <Rule x1={24} y1={306} x2={576} y2={306} opacity={0.18} />
        <Note x={24} y={322} size={8} minor>
          REACTION / FIRST PRINCIPLES
        </Note>
        <Note x={24} y={342} size={12} fill={INK} opacity={0.9}>
          2H₂ + O₂ → 2H₂O
        </Note>
        <Note x={24} y={354} size={7} fill={ACCENT}>
          exothermic · feasible at 298 K
        </Note>
        <Arrow x1={190} y1={336} x2={224} y2={336} accent opacity={0.8} />
        <Note x={207} y={330} size={6.4} anchor="middle" minor>
          solver
        </Note>
        <g>
          {['multi-element', 'Pauling', 'VSEPR', 'thermal'].map((label, index) => (
            <g key={label}>
              <rect x={236 + index * 60} y={318} width={52} height={30} fill="none" stroke={INK} strokeOpacity="0.18" />
              <Note x={240 + index * 60} y={330} size={6.2}>
                {label}
              </Note>
              <Bars
                values={[2, 4, 3, 5, 4, 6, 5, 7]}
                x={240 + index * 60}
                y={334}
                w={43}
                h={9}
                accentIndex={index === 0 ? 7 : -1}
                opacity={0.22}
              />
            </g>
          ))}
        </g>
        <Legend
          x={516}
          y={322}
          items={[
            { shape: 'dot', label: 'nucleus', accent: true },
            { shape: 'ring', label: 'orbital' },
          ]}
        />
      </g>
    </g>
  )
}
