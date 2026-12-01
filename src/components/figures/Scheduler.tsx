import { ACCENT, Arrow, INK, MUTED, Note, Panel } from './parts'

const LANES = [
  {
    id: 'P0',
    score: '0.98',
    tasks: ['t-4821', 't-4822', 't-4823'],
    claimed: 1,
  },
  {
    id: 'P1',
    score: '0.61',
    tasks: ['t-4818', 't-4819', 't-4820'],
    claimed: -1,
  },
  {
    id: 'P2',
    score: '0.24',
    tasks: ['t-4809', 't-4810', 't-4811'],
    claimed: -1,
  },
]

const WORKERS = [
  ['W1', 't-4821', 'alive'],
  ['W2', 't-4818', 'alive'],
  ['W3', '—', 'idle'],
] as const

const TIMELINE = [
  { task: 't-4821', claim: [4, 14], end: [14, 22], kind: 'ack' },
  { task: 't-4822', claim: [10, 20], end: [24, 28], kind: 'retry' },
  { task: 't-4818', claim: [18, 28], end: [44, 52], kind: 'reclaim' },
  { task: 't-4819', claim: [32, 42], end: [42, 50], kind: 'ack' },
  { task: 't-4823', claim: [46, 56], end: [66, 74], kind: 'dead' },
] as const

const HEARTBEAT = [0, 1, 0, -1, 0, 5, -6, 0, 1, 0, -1, 0, 0, 4, -3, 0, 0, 1, 0]

function ecg(x: number, y: number, w: number, h: number) {
  const step = w / (HEARTBEAT.length - 1)
  return HEARTBEAT.map((value, index) => `${x + index * step},${y + h / 2 - (value / 6) * (h / 2)}`).join(' ')
}

export default function Scheduler() {
  return (
    <g>
      <Panel x={24} y={38} w={196} h={210} label="PRIORITY QUEUE / REDIS ZSET" />
      <g>
        {LANES.map((lane, laneIndex) => {
          const y = 82 + laneIndex * 52
          return (
            <g key={lane.id}>
              <Note x={34} y={y - 12} size={7.2} fill={laneIndex === 0 ? ACCENT : INK}>
                {lane.id}
              </Note>
              <Note x={208} y={y - 12} size={5.8} anchor="end" minor>
                score {lane.score}
              </Note>
              <line x1={34} y1={y + 4} x2={208} y2={y + 4} stroke={INK} strokeOpacity="0.12" />
              {lane.tasks.map((task, index) => {
                const active = lane.claimed === index
                return (
                  <g key={task}>
                    <rect
                      x={38 + index * 56}
                      y={y - 8}
                      width={50}
                      height={22}
                      fill={active ? ACCENT : INK}
                      fillOpacity={active ? 0.12 : 0.04}
                      stroke={active ? ACCENT : INK}
                      strokeOpacity={active ? 0.8 : 0.24}
                    />
                    <Note x={42 + index * 56} y={y + 1} size={5.8} fill={active ? ACCENT : MUTED}>
                      {task}
                    </Note>
                    <Note x={42 + index * 56} y={y + 10} size={5.2} minor>
                      {active ? 'claimed' : `p${laneIndex + 1}`}
                    </Note>
                  </g>
                )
              })}
            </g>
          )
        })}
        <Note x={34} y={236} size={5.8} minor>
          ZADD priority score
        </Note>
        <Note x={34} y={244} size={5.8} fill={ACCENT}>
          ZPOPMAX atomic claim
        </Note>
      </g>

      <Panel x={232} y={38} w={168} h={210} label="WORKERS / HEARTBEAT" />
      <g>
        {WORKERS.map(([id, task, status], index) => {
          const y = 60 + index * 48
          const alive = status === 'alive'
          return (
            <g key={id}>
              <rect x={242} y={y} width={148} height={38} fill="none" stroke={INK} strokeOpacity="0.24" />
              <Note x={250} y={y + 12} size={6.8} fill={alive ? INK : MUTED}>
                {id}
              </Note>
              <circle cx={266} cy={y + 9} r="2" fill={alive ? ACCENT : INK} fillOpacity={alive ? 1 : 0.25} />
              <polyline points={ecg(274, y + 4, 62, 16)} fill="none" stroke={alive ? ACCENT : INK} strokeOpacity={alive ? 0.8 : 0.25} strokeWidth="1" />
              <Note x={344} y={y + 12} size={5.4} minor>
                {status}
              </Note>
              <Note x={250} y={y + 28} size={5.8} fill={alive ? INK : MUTED}>
                {task}
              </Note>
              <Note x={382} y={y + 28} size={5.4} anchor="end" minor>
                {alive ? 'lease 30s' : 'ready'}
              </Note>
            </g>
          )
        })}
        <Note x={242} y={206} size={5.8} minor>
          reclamation scan
        </Note>
        <line x1={242} y1={212} x2={390} y2={212} stroke={INK} strokeOpacity="0.16" />
        <Note x={242} y={226} size={5.6} fill={INK} opacity={0.85}>
          SET task:id worker NX PX 30000
        </Note>
        <Note x={242} y={238} size={5.6} fill={ACCENT}>
          Lua · idempotent claim
        </Note>
      </g>

      <g>
        {[0, 1, 2].map((index) => (
          <Arrow key={index} x1={222} y1={82 + index * 52} x2={240} y2={82 + index * 52} opacity={0.3} />
        ))}
      </g>

      <Panel x={412} y={38} w={164} h={112} label="RETRY / BACKOFF" />
      <g>
        <line x1={424} y1={132} x2={566} y2={132} stroke={INK} strokeOpacity="0.28" />
        <line x1={424} y1={60} x2={424} y2={132} stroke={INK} strokeOpacity="0.28" />
        <path d="M424 126 H452 V116 H486 V102 H520 V84 H552 V68 H566" fill="none" stroke={ACCENT} strokeOpacity="0.75" strokeWidth="1.3" />
        {[126, 116, 102, 84, 68].map((y, index) => (
          <circle key={y} cx={[424, 452, 486, 520, 552][index]} cy={y} r="2.2" fill={ACCENT} fillOpacity="0.8" />
        ))}
        <Note x={452} y={144} size={5.6} anchor="middle" minor>
          2s
        </Note>
        <Note x={486} y={144} size={5.6} anchor="middle" minor>
          4s
        </Note>
        <Note x={520} y={144} size={5.6} anchor="middle" minor>
          8s
        </Note>
        <Note x={552} y={144} size={5.6} anchor="middle" fill={ACCENT}>
          DLQ
        </Note>
        <Note x={428} y={72} size={5.6} minor>
          attempts
        </Note>
        <Note x={428} y={90} size={5.6} fill={ACCENT}>
          2 → 4 → 8
        </Note>
      </g>

      <Panel x={412} y={160} w={164} h={88} label="RATE LIMIT / 50·MIN" />
      <g>
        <path d="M430 190 H458 L452 216 H436 Z" fill={ACCENT} fillOpacity="0.08" stroke={INK} strokeOpacity="0.35" />
        <Note x={444} y={206} size={7} anchor="middle" fill={ACCENT}>
          31
        </Note>
        {Array.from({ length: 12 }, (_, index) => (
          <circle key={index} cx={434 + (index % 4) * 7} cy={186 + Math.floor(index / 4) * 5} r="1.5" fill={ACCENT} fillOpacity="0.55" />
        ))}
        <path d="M492 214 A24 24 0 0 1 540 214" fill="none" stroke={INK} strokeOpacity="0.14" strokeWidth="6" />
        <path d="M492 214 A24 24 0 0 1 526 190" fill="none" stroke={ACCENT} strokeOpacity="0.8" strokeWidth="6" />
        <Note x={516} y={208} size={7} anchor="middle">
          50
        </Note>
        <Note x={516} y={220} size={5.4} anchor="middle" minor>
          per min / IP
        </Note>
        <Note x={552} y={196} size={5.6} fill={ACCENT}>
          429
        </Note>
        <Note x={552} y={206} size={5.4} minor>
          token
        </Note>
        <Note x={552} y={216} size={5.4} minor>
          bucket
        </Note>
      </g>

      <Panel x={24} y={258} w={552} h={94} label="TIMELINE / CLAIM · ACK · RECLAIM" />
      <g>
        {TIMELINE.map((row, index) => {
          const y = 288 + index * 12
          const claimX = 70 + (row.claim[0] / 90) * 484
          const claimW = ((row.claim[1] - row.claim[0]) / 90) * 484
          const endX = 70 + (row.end[0] / 90) * 484
          const endW = ((row.end[1] - row.end[0]) / 90) * 484
          return (
            <g key={row.task}>
              <Note x={36} y={y + 3} size={5.8}>
                {row.task}
              </Note>
              <line x1={70} y1={y} x2={554} y2={y} stroke={INK} strokeOpacity="0.08" />
              <rect x={claimX} y={y - 4} width={claimW} height={7} fill={INK} fillOpacity="0.22" />
              <rect
                x={endX}
                y={y - 4}
                width={endW}
                height={7}
                fill={row.kind === 'dead' ? ACCENT : row.kind === 'reclaim' ? INK : ACCENT}
                fillOpacity={row.kind === 'dead' ? 0.9 : row.kind === 'reclaim' ? 0.35 : 0.75}
              />
              <Note x={endX + endW + 3} y={y + 3} size={5} fill={row.kind === 'dead' ? ACCENT : MUTED}>
                {row.kind}
              </Note>
            </g>
          )
        })}
        <line x1={70} y1={342} x2={554} y2={342} stroke={INK} strokeOpacity="0.3" />
        {[0, 30, 60, 90].map((tick) => (
          <g key={tick}>
            <line x1={70 + (tick / 90) * 484} y1={342} x2={70 + (tick / 90) * 484} y2={346} stroke={INK} strokeOpacity="0.3" />
            <Note x={70 + (tick / 90) * 484} y={352} size={5.6} anchor="middle" minor>
              {tick}s
            </Note>
          </g>
        ))}
        <Note x={566} y={270} size={5.8} anchor="end" fill={ACCENT}>
          PostgreSQL DLQ
        </Note>
      </g>
    </g>
  )
}
