import { ACCENT, Cylinder, DotField, INK, MUTED, Note, Panel, Sparkline, makeRng } from './parts'

const WORDS = [
  { label: 'sonder', x: 300, y: 176, size: 6, accent: true },
  { label: 'liminal', x: 206, y: 124, size: 4 },
  { label: 'petrichor', x: 240, y: 214, size: 4 },
  { label: 'aureate', x: 362, y: 238, size: 3.6 },
  { label: 'veil', x: 168, y: 226, size: 3.2 },
  { label: 'halcyon', x: 456, y: 196, size: 3.8 },
  { label: 'lacuna', x: 248, y: 276, size: 3.2 },
  { label: 'ephemera', x: 118, y: 168, size: 3.4 },
  { label: 'verdant', x: 496, y: 272, size: 3.4 },
  { label: 'reverie', x: 226, y: 68, size: 3.4 },
  { label: 'gossamer', x: 332, y: 54, size: 3.6 },
  { label: 'susurrus', x: 392, y: 268, size: 3.2 },
  { label: 'mellifluous', x: 148, y: 252, size: 2.8 },
  { label: 'quiescent', x: 196, y: 86, size: 2.8 },
  { label: 'eidolon', x: 330, y: 300, size: 2.8 },
]

const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [1, 7],
  [1, 13],
  [2, 10],
  [2, 12],
  [2, 14],
  [3, 6],
  [3, 8],
  [4, 7],
  [4, 13],
  [5, 8],
  [5, 11],
  [6, 14],
  [7, 9],
  [9, 13],
  [10, 12],
  [11, 12],
  [8, 11],
  [3, 14],
  [1, 9],
  [5, 10],
]

const STREAK = Array.from({ length: 35 }, (_, index) => {
  const rand = makeRng(index * 7 + 3)
  return index > 20 ? rand() > 0.18 : rand() > 0.55
})

const GROWTH = [4, 7, 6, 11, 10, 14, 13, 19, 18, 24, 23, 31, 30, 38, 36, 46]

export default function Vocab() {
  const rand = makeRng(27)
  const dust = Array.from({ length: 55 }, () => ({
    x: 30 + rand() * 540,
    y: 34 + rand() * 300,
    r: 0.5 + rand() * 1.1,
    o: 0.1 + rand() * 0.35,
  }))

  return (
    <g>
      <DotField x={28} y={34} w={544} h={300} step={13} r={0.7} opacity={0.08} seed={5} skip={0.55} />
      {dust.map((star, index) => (
        <circle key={index} cx={star.x} cy={star.y} r={star.r} fill={INK} fillOpacity={star.o} />
      ))}

      {[42, 74, 108].map((radius) => (
        <ellipse
          key={radius}
          cx={300}
          cy={176}
          rx={radius}
          ry={radius * 0.72}
          fill="none"
          stroke={INK}
          strokeOpacity="0.12"
          strokeDasharray="2 5"
        />
      ))}

      <g>
        {LINKS.map(([a, b], index) => (
          <line
            key={index}
            x1={WORDS[a].x}
            y1={WORDS[a].y}
            x2={WORDS[b].x}
            y2={WORDS[b].y}
            stroke={a === 0 || b === 0 ? ACCENT : INK}
            strokeOpacity={a === 0 || b === 0 ? 0.36 : 0.16}
            strokeWidth={a === 0 || b === 0 ? 1.1 : 0.8}
          />
        ))}
        {WORDS.map((word) => (
          <g key={word.label}>
            {word.accent && (
              <>
                <circle cx={word.x} cy={word.y} r={12} fill="none" stroke={ACCENT} strokeOpacity="0.3" />
                <circle cx={word.x} cy={word.y} r={19} fill="none" stroke={ACCENT} strokeOpacity="0.14" />
              </>
            )}
            <circle
              cx={word.x}
              cy={word.y}
              r={word.accent ? 4.6 : word.size * 0.62}
              fill={word.accent ? ACCENT : INK}
              fillOpacity={word.accent ? 1 : 0.5}
            />
            <Note
              x={word.x + (word.accent ? 0 : 8)}
              y={word.y + (word.accent ? -12 : -6)}
              size={word.accent ? 10 : 7}
              anchor={word.accent ? 'middle' : 'start'}
              fill={word.accent ? ACCENT : MUTED}
            >
              {word.label}
            </Note>
          </g>
        ))}
      </g>

      <g>
        <path d="M168 226 Q220 190 300 176 Q380 162 456 196" fill="none" stroke={ACCENT} strokeOpacity="0.3" strokeDasharray="3 5" />
        <Note x={300} y={196} size={5.8} anchor="middle" fill={ACCENT}>
          session path · 6 words
        </Note>
        <Note x={300} y={332} size={6.2} anchor="middle" minor>
          every word is a node; synonyms are edges
        </Note>
      </g>

      <Panel x={24} y={38} w={158} h={116} label="WORD CARD" fill="var(--surface)" />
      <g>
        <text x={34} y={76} fill={INK} fontFamily="var(--font-display-stack)" fontSize="16" fontWeight="600" letterSpacing="-0.03em">
          sonder
        </text>
        <Note x={34} y={90} size={6.4} fill={ACCENT}>
          /ˈsɒn.dər/ · noun
        </Note>
        <Note x={34} y={104} size={6.4}>
          the profound feeling that
        </Note>
        <Note x={34} y={114} size={6.4}>
          strangers have lives as vivid
        </Note>
        <Note x={34} y={124} size={6.4}>
          and intricate as your own.
        </Note>
        <line x1={34} y1={132} x2={172} y2={132} stroke={INK} strokeOpacity="0.18" />
        {['awareness', 'empathy', 'epiphany'].map((tag, index) => (
          <g key={tag}>
            <rect x={34 + index * 43} y={138} width={40} height={10} fill="none" stroke={INK} strokeOpacity="0.22" />
            <Note x={54 + index * 43} y={145.5} size={5} anchor="middle">
              {tag}
            </Note>
          </g>
        ))}
      </g>

      <Panel x={430} y={38} w={146} h={120} label="STREAK / 5 WEEKS" />
      <g>
        {STREAK.map((filled, index) => {
          const col = index % 7
          const row = Math.floor(index / 7)
          return (
            <rect
              key={index}
              x={440 + col * 16}
              y={72 + row * 13}
              width={13}
              height={10}
              fill={filled ? ACCENT : INK}
              fillOpacity={filled ? 0.7 : 0.07}
              stroke={filled ? ACCENT : INK}
              strokeOpacity={filled ? 0.8 : 0.14}
              strokeWidth="0.6"
            />
          )
        })}
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
          <Note key={`${day}-${index}`} x={446 + index * 16} y={66} size={5.4} anchor="middle" minor>
            {day}
          </Note>
        ))}
        <Note x={440} y={148} size={6.4} fill={ACCENT}>
          current streak
        </Note>
        <Note x={568} y={148} size={6.2} anchor="end" minor>
          all local
        </Note>
      </g>

      <Panel x={24} y={284} w={186} h={68} label="LOCAL STORE" />
      <g>
        <Cylinder x={38} y={310} w={26} h={26} />
        <Note x={78} y={308} size={6.8}>
          SwiftData
        </Note>
        <Note x={78} y={320} size={6.2} minor>
          iOS 17+ · local only
        </Note>
        <Note x={78} y={332} size={6.2} minor>
          no account · no sync
        </Note>
        <Note x={38} y={346} size={5.8} minor>
          persists across launches
        </Note>
      </g>

      <Panel x={382} y={284} w={194} h={68} label="SEARCH / RECENT" />
      <g>
        <rect x={392} y={302} width={104} height={14} fill={INK} fillOpacity="0.04" stroke={INK} strokeOpacity="0.22" />
        <circle cx={399} cy={308} r="3" fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="0.9" />
        <line x1={401.5} y1={310.5} x2={404.5} y2={313.5} stroke={INK} strokeOpacity="0.5" strokeWidth="0.9" />
        <Note x={408} y={311} size={6.4}>
          sonder
        </Note>
        <line x1={436} y1={305} x2={436} y2={313} stroke={ACCENT} strokeWidth="0.9" />
        <Note x={392} y={330} size={6}>
          petrichor
        </Note>
        <Note x={446} y={330} size={6}>
          liminal
        </Note>
        <Note x={500} y={330} size={6}>
          lacuna
        </Note>
        <Note x={392} y={344} size={5.8} minor>
          words added / week
        </Note>
        <Sparkline values={GROWTH} x={500} y={300} w={64} h={36} accent fill />
      </g>
    </g>
  )
}
