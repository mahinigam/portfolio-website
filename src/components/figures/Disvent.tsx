import { ACCENT, Arrow, Bars, Cylinder, Hatch, INK, Note, Panel, Rule, Sparkline, makeRng } from './parts'

const JITTER = makeRng(77)
const THROUGHPUT = Array.from({ length: 31 }, (_, index) => {
  const base = 1450 + index * 36
  const wave = Math.sin(index / 2.4) * 230
  return Math.max(500, base + wave + JITTER() * 180)
})

const PARTITIONS = [0.42, 0.68, 0.31, 0.86]
const HEAT = Array.from({ length: 48 }, () => JITTER())

const PIPELINE = [
  { label: 'ingest', values: [12, 18, 15, 24, 21, 29, 26, 34, 31, 38, 36, 42], status: 'ok' },
  { label: 'process', values: [9, 12, 18, 16, 22, 20, 27, 24, 31, 28, 35, 33], status: 'ok' },
  { label: 'serve', values: [5, 7, 6, 9, 8, 11, 10, 13, 12, 15, 14, 17], status: 'warn' },
]

const TEST_COUNT = 28

export default function Disvent() {
  return (
    <g>
      <Panel x={24} y={38} w={112} h={144} label="SOURCES" />
      {['api', 'ledger', 'wire'].map((source, index) => (
        <g key={source}>
          <rect x={32} y={58 + index * 36} width={96} height={24} fill="none" stroke={INK} strokeOpacity="0.28" />
          <circle cx={40} cy={70 + index * 36} r="2" fill={index === 1 ? ACCENT : INK} fillOpacity={index === 1 ? 1 : 0.4} />
          <Note x={48} y={74 + index * 36} size={7.4}>
            {source}
          </Note>
          <Note x={120} y={74 + index * 36} size={6.2} anchor="end" minor>
            {index === 1 ? '1.2k/s' : '640/s'}
          </Note>
          <Arrow x1={128} y1={70 + index * 36} x2={144} y2={70 + index * 36} opacity={0.35} />
        </g>
      ))}
      <Note x={32} y={170} size={6.2} minor>
        3 producers · Avro
      </Note>

      <Panel x={144} y={38} w={190} h={144} label="REDPANDA / AVRO" />
      <g>
        {PARTITIONS.map((fill, row) => (
          <g key={row}>
            <Note x={152} y={72 + row * 24} size={6.2}>
              P{row}
            </Note>
            {Array.from({ length: 9 }, (_, index) => {
              const x = 166 + index * 18
              const active = index / 9 < fill
              return (
                <rect
                  key={index}
                  x={x}
                  y={63 + row * 24}
                  width={16}
                  height={14}
                  fill={index === 8 && row === 3 ? ACCENT : INK}
                  fillOpacity={index === 8 && row === 3 ? 0.85 : active ? 0.28 : 0.07}
                  stroke={INK}
                  strokeOpacity="0.14"
                  strokeWidth="0.5"
                />
              )
            })}
            <Note x={330} y={72 + row * 24} size={6} anchor="end" minor>
              {String(8812 + row * 196).slice(0, 4)}
            </Note>
          </g>
        ))}
        <Note x={152} y={166} size={6.2} minor>
          offset 0 → 18,204 · keyed by account
        </Note>
        <Note x={152} y={176} size={6.2} fill={ACCENT}>
          latest offset 18,204
        </Note>
      </g>

      <Panel x={346} y={38} w={126} h={144} label="WINDOW / 60s" />
      <g>
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={row}>
            <rect
              x={356 + row * 8}
              y={60 + row * 17}
              width={72}
              height={13}
              fill={row === 4 ? ACCENT : INK}
              fillOpacity={row === 4 ? 0.1 : 0.05}
              stroke={row === 4 ? ACCENT : INK}
              strokeOpacity={row === 4 ? 0.7 : 0.22}
            />
            {row < 4 && <Hatch x={356 + row * 8 + 56} y={60 + row * 17} w={16} h={13} tone="ink" />}
          </g>
        ))}
        <line x1={430} y1={52} x2={430} y2={152} stroke={ACCENT} strokeOpacity="0.55" strokeDasharray="3 3" />
        <Note x={432} y={150} size={5.8} fill={ACCENT}>
          watermark
        </Note>
        <Note x={356} y={166} size={6.2} minor>
          sliding · event time
        </Note>
        <Note x={356} y={176} size={6.2} minor>
          dedupe · 60s
        </Note>
        <Arrow x1={432} y1={100} x2={470} y2={100} accent opacity={0.7} />
      </g>

      <Panel x={482} y={38} w={94} h={144} label="CLICKHOUSE" />
      <g>
        {Array.from({ length: 48 }, (_, index) => {
          const col = index % 8
          const row = Math.floor(index / 8)
          const value = HEAT[index]
          return (
            <rect
              key={index}
              x={490 + col * 10}
              y={62 + row * 10}
              width={9}
              height={9}
              fill={value > 0.82 ? ACCENT : INK}
              fillOpacity={value > 0.82 ? 0.66 : 0.06 + value * 0.26}
            />
          )
        })}
        <Note x={490} y={136} size={6.2} minor>
          query p95
        </Note>
        <Note x={490} y={149} size={7} fill={ACCENT}>
          &lt; 1s
        </Note>
        <Note x={490} y={164} size={6.2} minor>
          columnar
        </Note>
      </g>

      <Panel x={24} y={192} w={284} h={160} label="THROUGHPUT / 2,500 TX·S⁻¹" />
      <g>
        {[0, 1, 2, 3].map((row) => (
          <Rule key={row} x1={40} y1={226 + row * 26} x2={296} y2={226 + row * 26} opacity={0.1} />
        ))}
        <line x1={40} y1={226} x2={296} y2={226} stroke={INK} strokeOpacity="0.3" />
        <line x1={40} y1={330} x2={296} y2={330} stroke={INK} strokeOpacity="0.3" />
        <polyline
          points={THROUGHPUT.map((value, index) => `${40 + (256 / 30) * index},${330 - (value / 3000) * 104}`).join(' ')}
          fill="none"
          stroke={INK}
          strokeOpacity="0.5"
          strokeWidth="1.3"
        />
        <polygon
          points={`40,330 ${THROUGHPUT.map((value, index) => `${40 + (256 / 30) * index},${330 - (value / 3000) * 104}`).join(' ')} 296,330`}
          fill={ACCENT}
          fillOpacity="0.06"
        />
        <line x1={40} y1={330 - (2500 / 3000) * 104} x2={296} y2={330 - (2500 / 3000) * 104} stroke={ACCENT} strokeOpacity="0.5" strokeDasharray="3 3" />
        <Note x={294} y={330 - (2500 / 3000) * 104 - 3} size={6} anchor="end" fill={ACCENT}>
          2,500
        </Note>
        <circle cx={40 + (256 / 30) * 22} cy={330 - (THROUGHPUT[22] / 3000) * 104} r="2.6" fill={ACCENT} />
        <Note x={40 + (256 / 30) * 22} y={330 - (THROUGHPUT[22] / 3000) * 104 - 8} size={6} anchor="middle" fill={ACCENT}>
          peak 3.1k
        </Note>
        <Note x={40} y={216} size={6.2} minor>
          tx / sec
        </Note>
        <Note x={40} y={344} size={6.2} minor>
          0s
        </Note>
        <Note x={296} y={344} size={6.2} anchor="end" minor>
          60s
        </Note>
      </g>

      <Panel x={320} y={192} w={256} h={160} label="PIPELINE / STATE" />
      <g>
        {PIPELINE.map((stage, index) => (
          <g key={stage.label}>
            <Note x={330} y={224 + index * 34} size={6.8}>
              {stage.label}
            </Note>
            <circle cx={382} cy={221 + index * 34} r="2.2" fill={stage.status === 'ok' ? INK : ACCENT} fillOpacity={stage.status === 'ok' ? 0.5 : 1} />
            <Sparkline
              values={stage.values}
              x={398}
              y={212 + index * 34}
              w={104}
              h={20}
              accent={stage.status !== 'ok'}
              fill
              opacity={0.4}
            />
            <Note x={566} y={224 + index * 34} size={6.2} anchor="end" minor>
              {stage.status === 'ok' ? 'nominal' : 'lag 2.4s'}
            </Note>
          </g>
        ))}
        <Rule x1={330} y1={300} x2={566} y2={300} opacity={0.14} />
        <Note x={330} y={316} size={6.2} minor>
          Prometheus scrapes
        </Note>
        {Array.from({ length: 24 }, (_, index) => (
          <line
            key={index}
            x1={402 + index * 6.6}
            y1={303}
            x2={402 + index * 6.6}
            y2={index % 4 === 0 ? 310 : 306}
            stroke={INK}
            strokeOpacity={index % 4 === 0 ? 0.4 : 0.18}
            strokeWidth="0.8"
          />
        ))}
        <Note x={330} y={336} size={6.2} minor>
          tests
        </Note>
        <Note x={352} y={336} size={7.2} fill={ACCENT}>
          {TEST_COUNT} passing
        </Note>
        <Cylinder x={470} y={322} w={22} h={20} accent />
        <Note x={500} y={316} size={6.2} minor>
          Grafana dashboards
        </Note>
        <Bars values={[3, 5, 4, 7, 6, 9, 8, 11]} x={530} y={324} w={36} h={10} accentIndex={7} opacity={0.25} />
      </g>
    </g>
  )
}
