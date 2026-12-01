import { ACCENT, Arrow, Bracket, INK, MUTED, Note, Panel, Rule } from './parts'

const PAGE_LINES = [
  [0.62, 0.9, 0.84, 0.68],
  [0.88, 0.74, 0.92, 0.52],
  [0.7, 0.94, 0.66],
  [0.84, 0.58, 0.9, 0.72],
  [0.5, 0.86, 0.78, 0.64],
  [0.9, 0.7, 0.56],
  [0.72, 0.88, 0.6],
  [0.9, 0.66, 0.84, 0.58],
  [0.64, 0.92, 0.74],
  [0.86, 0.7, 0.9, 0.62],
  [0.58, 0.88, 0.76],
  [0.8, 0.54, 0.86, 0.68],
]

const FIELDS = [
  ['party', 'Acme Holdings', 0.99, false],
  ['effective', '2024-03-01', 0.98, false],
  ['liability_cap', '$2.4M', 0.97, true],
  ['termination', '90 days', 0.94, false],
  ['governing_law', 'New York', 0.96, false],
  ['renewal', 'auto · 12 mo', 0.88, false],
] as const

export default function AegisMind() {
  return (
    <g>
      <Panel x={24} y={38} w={236} h={272} label="SOURCE / PAGE 07" />
      <g>
        <rect x={48} y={64} width={188} height={224} fill="var(--raised)" stroke={INK} strokeOpacity="0.25" />
        <rect x={58} y={74} width={54} height={7} fill={INK} fillOpacity="0.5" />
        <Note x={58} y={94} size={5.8} minor>
          MASTER SERVICES AGREEMENT
        </Note>
        <line x1={58} y1={100} x2={226} y2={100} stroke={INK} strokeOpacity="0.16" />
        {PAGE_LINES.map((line, index) => (
          <g key={index}>
            {line.map((width, column) => (
              <rect
                key={column}
                x={58}
                y={112 + index * 14 + column * 4}
                width={width * 160}
                height={1.6}
                fill={INK}
                fillOpacity="0.22"
              />
            ))}
          </g>
        ))}

        <rect x={68} y={160} width={148} height={42} fill={ACCENT} fillOpacity="0.08" stroke={ACCENT} strokeOpacity="0.8" />
        <Bracket x={68} y={160} w={148} h={42} accent opacity={0.9} />
        <Note x={72} y={172} size={5.4} fill={ACCENT}>
          7.2 LIMITATION OF LIABILITY
        </Note>
        <Note x={72} y={182} size={5.2} fill={INK} opacity={0.8}>
          aggregate liability shall not exceed
        </Note>
        <Note x={72} y={191} size={5.2} fill={INK} opacity={0.8}>
          two million four hundred thousand dollars.
        </Note>

        <line x1={68} y1={160} x2={44} y2={152} stroke={ACCENT} strokeOpacity="0.5" strokeWidth="0.7" />
        <Note x={218} y={152} size={5.4} anchor="end" fill={ACCENT}>
          bbox 412, 663, 318, 96
        </Note>

        {Array.from({ length: 16 }, (_, index) => (
          <line key={index} x1={48 + index * 12} y1={58} x2={48 + index * 12} y2={62} stroke={INK} strokeOpacity="0.25" strokeWidth="0.7" />
        ))}
        {Array.from({ length: 19 }, (_, index) => (
          <line key={index} x1={42} y1={64 + index * 12} x2={46} y2={64 + index * 12} stroke={INK} strokeOpacity="0.25" strokeWidth="0.7" />
        ))}
        <Note x={48} y={300} size={5.8} minor>
          page 07 · sample document
        </Note>
        <Note x={226} y={300} size={5.8} anchor="end" fill={ACCENT}>
          clause grounded
        </Note>
      </g>

      <g>
        <Note x={276} y={52} size={7} minor>
          VISION
        </Note>
        {[86, 146, 206].map((y, index) => (
          <g key={y}>
            <rect x={278} y={y} width={58} height={36} fill="none" stroke={INK} strokeOpacity="0.28" />
            <Note x={307} y={y + 11} size={5.8} anchor="middle" minor>
              {['crop', 'read', 'bind'][index]}
            </Note>
            {index === 0 && (
              <g stroke={ACCENT} strokeOpacity="0.7" strokeWidth="0.8" fill="none">
                <rect x={292} y={y + 16} width={30} height={14} strokeDasharray="2 2" />
                <path d={`M288 ${y + 18} l4 -4 v8 z`} />
              </g>
            )}
            {index === 1 && (
              <g stroke={INK} strokeOpacity="0.5" fill="none">
                <ellipse cx={307} cy={y + 23} rx={12} ry={6} />
                <circle cx={307} cy={y + 23} r={2} fill={ACCENT} fillOpacity="1" />
              </g>
            )}
            {index === 2 && (
              <text x={307} y={y + 28} fill={ACCENT} fontFamily="var(--font-data-stack)" fontSize="12" textAnchor="middle">
                {'{ }'}
              </text>
            )}
            {index < 2 && <Arrow x1={307} y1={y + 36} x2={307} y2={y + 52} opacity={0.35} />}
          </g>
        ))}
        <Note x={307} y={252} size={5.6} anchor="middle" minor>
          Gemini 2.5
        </Note>
        <Note x={307} y={262} size={5.6} anchor="middle" minor>
          Flash
        </Note>
        <Note x={307} y={276} size={5.6} anchor="middle" fill={ACCENT}>
          Pydantic
        </Note>
        <Note x={307} y={286} size={5.6} anchor="middle" minor>
          deterministic
        </Note>
      </g>

      <Panel x={356} y={38} w={220} h={176} label="EXTRACTED / SCHEMA" />
      <g>
        <Note x={366} y={64} size={6.6} fill={INK}>
          {'{'}
        </Note>
        {FIELDS.map(([key, value, confidence, grounded], index) => {
          const y = 78 + index * 18
          return (
            <g key={key}>
              {grounded && <rect x={362} y={y - 8} width={208} height={13} fill={ACCENT} fillOpacity="0.08" />}
              <Note x={372} y={y} size={6.4} fill={grounded ? ACCENT : MUTED}>
                {key}
              </Note>
              <Note x={372} y={y + 6} size={5.4} opacity={0.8}>
                {value}
              </Note>
              <rect x={508} y={y - 4} width={40} height={3} fill={INK} fillOpacity="0.1" />
              <rect
                x={508}
                y={y - 4}
                width={40 * Number(confidence)}
                height={3}
                fill={grounded ? ACCENT : INK}
                fillOpacity={grounded ? 0.9 : 0.4}
              />
              <Note x={566} y={y} size={5.4} anchor="end" fill={grounded ? ACCENT : MUTED}>
                {Number(confidence).toFixed(2)}
              </Note>
            </g>
          )
        })}
        <Note x={366} y={196} size={6.6} fill={INK}>
          {'}'}
        </Note>
        <Note x={380} y={196} size={5.4} minor>
          strict schema · no prose
        </Note>
      </g>

      <Panel x={356} y={226} w={220} h={84} label="EVENT PATH / GCP" />
      <g>
        {['GCS', 'Eventarc', 'Run', 'Firestore'].map((label, index) => (
          <g key={label}>
            <rect x={364 + index * 52} y={250} width={46} height={20} fill="none" stroke={index === 2 ? ACCENT : INK} strokeOpacity={index === 2 ? 0.7 : 0.26} />
            <Note x={387 + index * 52} y={263} size={5.6} anchor="middle" fill={index === 2 ? ACCENT : INK}>
              {label}
            </Note>
            {index < 3 && <Arrow x1={410 + index * 52} y1={260} x2={416 + index * 52} y2={260} opacity={0.3} />}
          </g>
        ))}
        <line x1={364} y1={284} x2={452} y2={284} stroke={INK} strokeOpacity="0.14" />
        <rect x={364} y={288} width={84} height={13} fill="none" stroke={INK} strokeOpacity="0.2" strokeDasharray="2 2" />
        <Note x={406} y={297} size={5.4} anchor="middle">
          Pub/Sub · DLQ
        </Note>
        <Note x={460} y={292} size={6} fill={ACCENT}>
          human in the loop
        </Note>
        <Note x={460} y={302} size={5.4} minor>
          review before commit
        </Note>
      </g>

      <g>
        <Rule x1={24} y1={322} x2={576} y2={322} opacity={0.18} />
        <Note x={24} y={338} size={6.4} fill={ACCENT}>
          grounded ✓
        </Note>
        <Note x={72} y={338} size={6.4} minor>
          page 07 · bbox 412,663,318,96 · confidence 0.97
        </Note>
        <Note x={576} y={338} size={6.4} anchor="end" minor>
          zero idle cost · async
        </Note>
        <Note x={24} y={350} size={6} minor>
          async pipeline · retries · no idle runtime
        </Note>
        <Note x={576} y={350} size={6} anchor="end" fill={ACCENT}>
          Pydantic schema · Firestore
        </Note>
      </g>
    </g>
  )
}
