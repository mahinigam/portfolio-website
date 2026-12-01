import { ACCENT, Bars, Hatch, INK, MUTED, Note, Panel, Rule } from './parts'

const CURVE_POINTS = [
  [56, 154],
  [78, 118],
  [100, 98],
  [122, 90],
  [146, 92],
  [170, 103],
  [194, 120],
  [218, 142],
  [242, 166],
  [266, 190],
  [294, 210],
  [322, 223],
  [352, 230],
]

const CURVE = CURVE_POINTS.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
const AREA = `${CURVE} L352 232 L56 232 Z`

const DISTRIBUTION = Array.from({ length: 36 }, (_, index) => {
  const left = 40 * Math.exp(-((index - 8) ** 2) / 26)
  const tail = 13 * Math.exp(-((index - 22) ** 2) / 90)
  return Math.max(1.5, left + tail + (index % 5) * 0.5)
})

const CALIBRATION = [
  [0.06, 0.05],
  [0.16, 0.18],
  [0.28, 0.26],
  [0.4, 0.41],
  [0.52, 0.5],
  [0.64, 0.66],
  [0.78, 0.75],
  [0.9, 0.92],
]

const STRESS = [
  { label: 'base', binary: 62, policy: 78, delta: '+5.1%' },
  { label: 'stress', binary: 48, policy: 66, delta: '+7.4%' },
  { label: 'severe', binary: 34, policy: 56, delta: '+9.7%' },
]

const LEDGER = [
  ['Grow', 'live', '0.18', 'approve'],
  ['Hold', 'review', '0.47', 'limit'],
  ['Restrict', 'block', '0.71', 'decline'],
] as const

export default function Breakpoint() {
  return (
    <g>
      <Panel x={24} y={38} w={344} h={216} label="ACTION POLICY MAP / CALIBRATED PD" />
      <g>
        <rect x={56} y={72} width={124} height={160} fill={ACCENT} fillOpacity="0.07" />
        <g opacity={0.45}>
          <Hatch x={180} y={72} w={46} h={160} tone="accent" />
        </g>
        <rect x={226} y={72} width={126} height={160} fill={INK} fillOpacity="0.035" />

        <path d={AREA} fill={ACCENT} fillOpacity="0.08" />
        <path d={CURVE} fill="none" stroke={INK} strokeOpacity="0.62" strokeWidth="1.4" />
        <line x1={56} y1={232} x2={352} y2={232} stroke={INK} strokeOpacity="0.45" />
        <line x1={56} y1={72} x2={56} y2={232} stroke={INK} strokeOpacity="0.45" />

        {[0.25, 0.5, 0.75].map((t) => (
          <g key={t}>
            <Rule x1={56 + 296 * t} y1={72} x2={56 + 296 * t} y2={232} opacity={0.08} />
            <Note x={56 + 296 * t} y={244} size={6.4} anchor="middle" minor>
              {t.toFixed(2)}
            </Note>
          </g>
        ))}
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <Rule x1={56} y1={232 - 160 * t} x2={352} y2={232 - 160 * t} opacity={0.06} />
            <Note x={50} y={235 - 160 * t} size={6.2} anchor="end" minor>
              {t === 0 ? '0' : t === 1 ? '+profit' : ''}
            </Note>
          </g>
        ))}

        <line x1={180} y1={72} x2={180} y2={232} stroke={ACCENT} strokeOpacity="0.55" strokeDasharray="4 3" />
        <line x1={226} y1={72} x2={226} y2={232} stroke={ACCENT} strokeOpacity="0.55" strokeDasharray="4 3" />
        <line x1={204} y1={72} x2={204} y2={232} stroke={INK} strokeOpacity="0.35" strokeDasharray="2 4" />
        <Note x={208} y={80} size={6.2} fill={MUTED}>
          binary 0.50
        </Note>

        <text x={112} y={110} fill={ACCENT} fontFamily="var(--font-data-stack)" fontSize="17" textAnchor="middle" fontWeight="500">
          60%
        </text>
        <Note x={112} y={122} size={6.6} anchor="middle" fill={ACCENT}>
          GROW
        </Note>
        <Note x={112} y={134} size={6.2} anchor="middle" minor>
          accept · expand
        </Note>

        <text x={203} y={110} fill={INK} fontFamily="var(--font-data-stack)" fontSize="15" textAnchor="middle" fontWeight="500">
          31%
        </text>
        <Note x={203} y={122} size={6.6} anchor="middle">
          HOLD
        </Note>
        <Note x={203} y={134} size={6.2} anchor="middle" minor>
          review · cap
        </Note>

        <text x={289} y={110} fill={INK} fontFamily="var(--font-data-stack)" fontSize="13" textAnchor="middle" fontWeight="500">
          9%
        </text>
        <Note x={289} y={122} size={6.6} anchor="middle">
          RESTRICT
        </Note>
        <Note x={289} y={134} size={6.2} anchor="middle" minor>
          decline · exit
        </Note>

        <Note x={56} y={258} size={6.4} minor>
          pd → default probability
        </Note>
        <Note x={352} y={258} size={6.4} anchor="end" minor>
          profit, not approval rate
        </Note>
        <Note x={306} y={168} size={6.4} fill={ACCENT}>
          profit-optimal
        </Note>
        <line x1={304} y1={171} x2={272} y2={182} stroke={ACCENT} strokeOpacity="0.5" strokeWidth="0.8" />
        <Note x={62} y={84} size={6.4} fill={MUTED}>
          policy boundary
        </Note>
      </g>

      <Panel x={380} y={38} w={196} h={104} label="SCORE DISTRIBUTION / 458,913" />
      <g>
        <Rule x1={390} y1={122} x2={566} y2={122} opacity={0.35} />
        <Bars values={DISTRIBUTION} x={390} y={80} w={176} h={42} accentIndex={8} opacity={0.28} />
        <line x1={390 + (176 / 36) * 15} y1={76} x2={390 + (176 / 36) * 15} y2={126} stroke={ACCENT} strokeOpacity={0.7} strokeDasharray="3 2" />
        <line x1={390 + (176 / 36) * 21} y1={76} x2={390 + (176 / 36) * 21} y2={126} stroke={ACCENT} strokeOpacity={0.7} strokeDasharray="3 2" />
        <Note x={390 + (176 / 36) * 15 - 2} y={72} size={6} anchor="end" fill={ACCENT}>
          0.42
        </Note>
        <Note x={390 + (176 / 36) * 21 + 2} y={72} size={6} fill={ACCENT}>
          0.58
        </Note>
        <Note x={390} y={136} size={6.2} minor>
          low risk
        </Note>
        <Note x={566} y={136} size={6.2} anchor="end" minor>
          high risk
        </Note>
      </g>

      <Panel x={380} y={152} w={196} h={102} label="CALIBRATION / OUT OF FOLD" />
      <g>
        <line x1={400} y1={238} x2={494} y2={238} stroke={INK} strokeOpacity="0.35" />
        <line x1={400} y1={238} x2={400} y2={172} stroke={INK} strokeOpacity="0.35" />
        <line x1={400} y1={238} x2={494} y2={172} stroke={INK} strokeOpacity="0.18" strokeDasharray="3 3" />
        <polyline
          points={CALIBRATION.map(([x, y]) => `${400 + x * 94},${238 - y * 66}`).join(' ')}
          fill="none"
          stroke={ACCENT}
          strokeOpacity="0.85"
          strokeWidth="1.3"
        />
        {CALIBRATION.map(([x, y], index) => (
          <circle key={index} cx={400 + x * 94} cy={238 - y * 66} r="2" fill={ACCENT} fillOpacity="0.9" />
        ))}
        <Note x={447} y={252} size={6.2} anchor="middle" minor>
          predicted
        </Note>
        <Note x={393} y={205} size={6.2} anchor="middle" minor rotate={-90}>
          observed
        </Note>
        <Note x={512} y={184} size={6.4} minor>
          AUC
        </Note>
        <text x={512} y={200} fill={INK} fontFamily="var(--font-data-stack)" fontSize="16" fontWeight="500">
          0.9584
        </text>
        <Note x={512} y={212} size={6.2} fill={ACCENT}>
          200 features
        </Note>
        <Note x={512} y={224} size={6.2} minor>
          LightGBM
        </Note>
        <Note x={512} y={236} size={6.2} minor>
          DuckDB · PyArrow
        </Note>
      </g>

      <Panel x={24} y={266} w={224} h={86} label="PROFIT UNDER STRESS" />
      <g>
        <line x1={38} y1={330} x2={238} y2={330} stroke={INK} strokeOpacity="0.3" />
        {STRESS.map((scenario, index) => {
          const x = 54 + index * 62
          return (
            <g key={scenario.label}>
              <rect x={x} y={330 - scenario.binary * 0.38} width={17} height={scenario.binary * 0.38} fill={INK} fillOpacity="0.2" />
              <rect x={x + 20} y={330 - scenario.policy * 0.38} width={17} height={scenario.policy * 0.38} fill={ACCENT} fillOpacity="0.8" />
              <Note x={x + 18} y={342} size={6.4} anchor="middle" minor>
                {scenario.label}
              </Note>
            </g>
          )
        })}
        <Note x={238} y={292} size={6.2} anchor="end" minor>
          net profit index
        </Note>
        <rect x={38} y={288} width={5} height={5} fill={INK} fillOpacity="0.2" />
        <Note x={46} y={293} size={6} minor>
          binary
        </Note>
        <rect x={84} y={288} width={5} height={5} fill={ACCENT} fillOpacity="0.8" />
        <Note x={92} y={293} size={6} minor>
          policy
        </Note>
      </g>

      <Panel x={260} y={266} w={148} h={86} label="WORST REGRET" />
      <g>
        <path d="M290 330 A28 28 0 0 1 346 330" fill="none" stroke={INK} strokeOpacity="0.14" strokeWidth="8" />
        <path d="M290 330 A28 28 0 0 1 306 306" fill="none" stroke={ACCENT} strokeWidth="8" />
        <text x={318} y={324} fill={INK} fontFamily="var(--font-data-stack)" fontSize="16" textAnchor="middle" fontWeight="500">
          1.83%
        </text>
        <Note x={318} y={338} size={6.2} anchor="middle" minor>
          vs binary minimax
        </Note>
        <Note x={272} y={292} size={6.2} minor>
          every scenario
        </Note>
      </g>

      <Panel x={420} y={266} w={156} h={86} label="DECISION LEDGER" />
      <g>
        {['actual', 'pred'].map((label, index) => (
          <Note key={label} x={478 + index * 46} y={288} size={6} anchor="middle" minor>
            {label}
          </Note>
        ))}
        {LEDGER.map((row, index) => (
          <g key={row[0]}>
            <Note x={426} y={300 + index * 16} size={6.2} fill={index === 0 ? ACCENT : MUTED}>
              {row[0]}
            </Note>
            <Note x={478} y={300 + index * 16} size={6.2} anchor="middle">
              {row[1]}
            </Note>
            <Note x={524} y={300 + index * 16} size={6.2} anchor="middle">
              {row[2]}
            </Note>
            <Note x={570} y={300 + index * 16} size={6} anchor="end" fill={row[3] === 'approve' ? ACCENT : MUTED}>
              {row[3]}
            </Note>
          </g>
        ))}
      </g>

      <Note x={576} y={346} size={6} anchor="end" minor>
        every cut priced · regret ≤ 1.83%
      </Note>
    </g>
  )
}
