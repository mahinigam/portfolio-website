import { ACCENT, Arrow, Bars, INK, MUTED, Note, Panel, Sparkline } from './parts'

type Point = [number, number]

const LAND: Point[][] = [
  // North America
  [[18, 18], [92, 10], [124, 26], [108, 44], [96, 58], [78, 66], [62, 88], [48, 84], [38, 60], [22, 50]],
  // Greenland
  [[108, 6], [126, 4], [130, 18], [116, 24], [106, 16]],
  // South America
  [[88, 92], [112, 86], [124, 102], [118, 126], [106, 154], [92, 148], [84, 120]],
  // Europe
  [[170, 26], [202, 20], [218, 32], [212, 46], [190, 52], [172, 44]],
  // Africa
  [[176, 54], [212, 50], [226, 68], [220, 92], [208, 116], [192, 132], [180, 112], [170, 84], [168, 64]],
  // Asia
  [[214, 18], [286, 12], [330, 24], [340, 40], [322, 56], [300, 60], [286, 74], [266, 62], [248, 66], [232, 52], [216, 44]],
  // India
  [[262, 68], [278, 66], [286, 82], [278, 96], [266, 88]],
  // South-east Asia
  [[296, 76], [318, 74], [328, 88], [310, 96], [298, 90]],
  // Australia
  [[302, 112], [334, 108], [344, 124], [332, 140], [312, 142], [298, 128]],
  // Japan
  [[334, 48], [342, 46], [344, 58], [336, 62]],
  // British Isles
  [[166, 30], [174, 28], [176, 38], [168, 40]],
  // Madagascar
  [[232, 104], [240, 102], [242, 116], [234, 118]],
  // New Zealand
  [[348, 138], [354, 136], [356, 146], [350, 148]],
]

function inside([px, py]: Point, polygon: Point[]) {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

const DOTS: Point[] = []
for (let y = 2; y <= 158; y += 6.5) {
  for (let x = 2; x <= 358; x += 6.5) {
    if (LAND.some((polygon) => inside([x, y], polygon))) DOTS.push([x, y])
  }
}

const project = ([x, y]: Point): Point => [40 + x * 0.945, 84 + y * 0.97]

const MARKERS: { name: string; at: Point; size: number; accent: boolean }[] = [
  { name: 'US', at: [70, 52], size: 2.6, accent: false },
  { name: 'BR', at: [104, 108], size: 2, accent: false },
  { name: 'UK', at: [170, 34], size: 2.2, accent: false },
  { name: 'EU', at: [192, 40], size: 3, accent: true },
  { name: 'NG', at: [190, 88], size: 2, accent: false },
  { name: 'ZA', at: [208, 122], size: 2, accent: false },
  { name: 'IN', at: [274, 78], size: 4, accent: true },
  { name: 'CN', at: [302, 50], size: 2.8, accent: false },
  { name: 'JP', at: [338, 56], size: 2.2, accent: false },
  { name: 'AU', at: [322, 126], size: 2.2, accent: false },
]

const SIGNALS = [
  ['01', 'IN', 'maritime talks resume', '0.91'],
  ['02', 'EU', 'energy package advances', '0.88'],
  ['03', 'CN', 'export controls tighten', '0.84'],
  ['04', 'US', 'rate path repriced', '0.79'],
  ['05', 'NG', 'port congestion eases', '0.72'],
  ['06', 'JP', 'yen intervention watch', '0.68'],
  ['07', 'BR', 'harvest outlook cut', '0.63'],
  ['08', 'ZA', 'grid load-shedding', '0.57'],
] as const

const PROVIDERS = [
  ['Reuters', 0.92, 'ok'],
  ['AP', 0.86, 'ok'],
  ['GNews', 0.71, 'ok'],
  ['GDELT', 0.54, 'warn'],
  ['ACLED', 0.63, 'ok'],
  ['Local', 0.38, 'warn'],
] as const

const WINDOW = [12, 18, 15, 24, 22, 31, 28, 36, 33, 42, 39, 48]

export default function AtlasIntelligence() {
  return (
    <g>
      <Panel x={24} y={38} w={376} h={252} label="WORLD / DOT MATRIX" />
      <g>
        <Note x={388} y={56} size={5.8} anchor="end" minor>
          6 providers · 3-day window
        </Note>
        <Note x={40} y={72} size={6.4} minor>
          GRATICULE / 30° · country clusters
        </Note>
        {[0, 90, 180, 270, 360].map((lon) => (
          <line key={lon} x1={40 + lon * 0.945} y1={84} x2={40 + lon * 0.945} y2={239} stroke={INK} strokeOpacity="0.07" />
        ))}
        {[0, 40, 80, 120, 160].map((lat) => (
          <line key={lat} x1={40} y1={84 + lat * 0.97} x2={380} y2={84 + lat * 0.97} stroke={INK} strokeOpacity="0.07" />
        ))}
        {DOTS.map((dot, index) => {
          const [x, y] = project(dot)
          return <circle key={index} cx={x} cy={y} r="0.95" fill={INK} fillOpacity="0.28" />
        })}

        {MARKERS.map((marker) => {
          const [x, y] = project(marker.at)
          return (
            <g key={marker.name}>
              {marker.accent && (
                <>
                  <circle cx={x} cy={y} r={marker.size + 5} fill="none" stroke={ACCENT} strokeOpacity="0.35" />
                  <circle cx={x} cy={y} r={marker.size + 9} fill="none" stroke={ACCENT} strokeOpacity="0.16" />
                  <line x1={x + marker.size + 10} y1={y} x2={x + 22} y2={y - 8} stroke={ACCENT} strokeOpacity="0.5" strokeWidth="0.8" />
                </>
              )}
              <circle cx={x} cy={y} r={marker.size} fill={marker.accent ? ACCENT : INK} fillOpacity={marker.accent ? 1 : 0.6} />
              <Note x={x + 4} y={y - 5} size={5.2} fill={marker.accent ? ACCENT : MUTED}>
                {marker.name}
              </Note>
            </g>
          )
        })}

        <line x1={project([274, 78])[0]} y1={project([274, 78])[1] + 2} x2={276} y2={176} stroke={ACCENT} strokeOpacity="0.4" strokeWidth="0.8" />
        <rect x={222} y={176} width={144} height={48} fill="var(--surface)" stroke={ACCENT} strokeOpacity="0.45" />
        <Note x={228} y={190} size={6.2} fill={ACCENT}>
          IN / SOUTH ASIA
        </Note>
        <Note x={228} y={202} size={6}>
          18 signals · score 0.91
        </Note>
        <Note x={228} y={214} size={5.6} minor>
          top: maritime talks resume
        </Note>
        <Bars values={[4, 7, 5, 9, 6, 10, 8]} x={228} y={218} w={38} h={4} accentIndex={6} opacity={0.3} />

        <Note x={40} y={258} size={5.8} minor>
          cluster legend
        </Note>
        {['SOUTH ASIA', 'EUROPE', 'EAST ASIA'].map((label, index) => (
          <g key={label}>
            <rect x={40 + index * 84} y={264} width={5} height={5} fill={index === 0 ? ACCENT : INK} fillOpacity={index === 0 ? 1 : 0.4} />
            <Note x={49 + index * 84} y={269} size={5.4} minor>
              {label}
            </Note>
          </g>
        ))}
        <Note x={380} y={269} size={5.6} anchor="end" minor>
          D-3 → now
        </Note>
        <Sparkline values={WINDOW} x={40} y={274} w={164} h={12} accent fill />
        <Note x={380} y={280} size={5.4} anchor="end" minor>
          1,695-line pipeline
        </Note>
      </g>

      <Panel x={412} y={38} w={164} h={154} label="SIGNALS / RANKED" />
      <g>
        {SIGNALS.map(([rank, code, headline, score], index) => {
          const y = 66 + index * 15
          return (
            <g key={rank}>
              <rect x={420} y={y - 8} width={148} height={13} fill={index === 0 ? ACCENT : INK} fillOpacity={index === 0 ? 0.05 : 0.02} />
              <Note x={420} y={y} size={5.6} fill={index === 0 ? ACCENT : MUTED}>
                {rank}
              </Note>
              <Note x={434} y={y} size={5.6} fill={index === 0 ? ACCENT : INK}>
                {code}
              </Note>
              <Note x={450} y={y} size={5.4}>
                {headline}
              </Note>
              <Note x={568} y={y} size={5.2} anchor="end" fill={index === 0 ? ACCENT : MUTED}>
                {score}
              </Note>
            </g>
          )
        })}
        <Note x={420} y={182} size={5.4} minor>
          rank = recency × source weight
        </Note>
      </g>

      <Panel x={412} y={202} w={164} h={88} label="PROVIDER / HEALTH" />
      <g>
        {PROVIDERS.map(([name, health, status], index) => {
          const y = 224 + index * 11
          return (
            <g key={name}>
              <circle cx={420} cy={y - 2} r="1.8" fill={status === 'ok' ? INK : ACCENT} fillOpacity={status === 'ok' ? 0.45 : 1} />
              <Note x={428} y={y} size={5.6}>
                {name}
              </Note>
              <rect x={470} y={y - 5} width={70} height={3} fill={INK} fillOpacity="0.08" />
              <rect
                x={470}
                y={y - 5}
                width={70 * Number(health)}
                height={3}
                fill={status === 'ok' ? INK : ACCENT}
                fillOpacity={status === 'ok' ? 0.35 : 0.8}
              />
              <Note x={568} y={y} size={5.2} anchor="end" fill={status === 'ok' ? MUTED : ACCENT}>
                {status}
              </Note>
            </g>
          )
        })}
      </g>

      <Panel x={24} y={298} w={552} h={56} label="PIPELINE / FETCH → BRIEF" />
      <g>
        {[
          ['fetch', '612'],
          ['dedupe', '418'],
          ['rank', '96'],
          ['cluster', '24'],
          ['summarize', '8'],
        ].map(([label, count], index) => (
          <g key={label}>
            <rect x={36 + index * 106} y={324} width={86} height={18} fill={index === 4 ? ACCENT : INK} fillOpacity={index === 4 ? 0.1 : 0.04} stroke={index === 4 ? ACCENT : INK} strokeOpacity={index === 4 ? 0.7 : 0.24} />
            <Note x={42 + index * 106} y={336} size={5.6} fill={index === 4 ? ACCENT : INK}>
              {label}
            </Note>
            <Note x={116 + index * 106} y={336} size={5.6} anchor="end" fill={index === 4 ? ACCENT : MUTED}>
              {count}
            </Note>
            {index < 4 && <Arrow x1={124 + index * 106} y1={333} x2={138 + index * 106} y2={333} opacity={0.3} />}
          </g>
        ))}
        <Note x={36} y={348} size={5.4} minor>
          dedupe by URL + embedding · uncertainty shown
        </Note>
        <Note x={568} y={310} size={5.6} anchor="end" fill={ACCENT}>
          7 backend tests
        </Note>
      </g>

    </g>
  )
}
