import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { CLUSTER_LABELS, POSITIONS, buildEdges } from '../../data/chartLayout'
import { domainCounts, domains, liveCount, projectsData } from '../../data/projectsData'
import type { DomainId } from '../../types/portfolio'

export type DomainFilter = 'all' | DomainId

interface InstrumentNetworkProps {
  onOpen: (id: string) => void
  filter?: DomainFilter
}

const GRID_STEP = 38

export default function InstrumentNetwork({ onOpen, filter = 'all' }: InstrumentNetworkProps) {
  const [selected, setSelected] = useState(
    () => (projectsData.find((project) => project.featured) ?? projectsData[0]).id,
  )
  const edges = useMemo(buildEdges, [])
  const active = projectsData.find((project) => project.id === selected) ?? projectsData[0]
  const activeDomain = domains.find((domain) => domain.id === active.domain)
  const dimmed = (id: string) => {
    if (filter === 'all') return false
    const project = projectsData.find((item) => item.id === id)
    return project?.domain !== filter
  }

  return (
    <section aria-label="System network" className="border border-line bg-surface">
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5">
        <span className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
          Network <span className="text-ink">/ 12 nodes</span>
        </span>
        <span className="data-face hidden text-[11px] uppercase tracking-[0.14em] text-muted sm:block">
          4 clusters · {liveCount} live
        </span>
      </div>

      <div className="relative hidden md:block">
        <svg
          viewBox="0 0 760 620"
          role="img"
          aria-label="Network of twelve systems positioned by domain cluster, connected by shared tools."
          className="h-auto w-full"
        >
          <defs>
            <pattern id="inst-grid" width={GRID_STEP} height={GRID_STEP} patternUnits="userSpaceOnUse">
              <path
                d={`M ${GRID_STEP} 0 L 0 0 0 ${GRID_STEP}`}
                fill="none"
                stroke="var(--ink)"
                strokeOpacity="0.05"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width="760" height="620" fill="url(#inst-grid)" />

          {[190, 380, 570].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="620"
              stroke="var(--ink)"
              strokeOpacity="0.09"
              strokeDasharray="2 6"
            />
          ))}
          {[160, 320, 480].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="760"
              y2={y}
              stroke="var(--ink)"
              strokeOpacity="0.09"
              strokeDasharray="2 6"
            />
          ))}

          {domainCounts.map((domain) => {
            const position = CLUSTER_LABELS[domain.id]
            return (
              <g key={domain.id}>
                <text
                  x={position.x}
                  y={position.y}
                  fill="var(--muted)"
                  fontFamily="var(--font-data-stack)"
                  fontSize="10"
                  letterSpacing="0.16em"
                >
                  {domain.short.toUpperCase()}
                </text>
                <line
                  x1={position.x}
                  y1={position.y + 8}
                  x2={position.x + 92}
                  y2={position.y + 8}
                  stroke="var(--ink)"
                  strokeOpacity="0.16"
                />
              </g>
            )
          })}

          {edges.map((edge) => {
            const isActive = edge.a === selected || edge.b === selected
            const isDimmed = dimmed(edge.a) || dimmed(edge.b)
            return (
              <line
                key={`${edge.a}-${edge.b}`}
                x1={POSITIONS[edge.a].x}
                y1={POSITIONS[edge.a].y}
                x2={POSITIONS[edge.b].x}
                y2={POSITIONS[edge.b].y}
                stroke={isActive && !isDimmed ? 'var(--accent)' : 'var(--ink)'}
                strokeOpacity={isDimmed ? 0.03 : isActive ? 0.55 : 0.1}
                strokeWidth={isActive && !isDimmed ? 1 : 1}
                className="transition-[fill,fill-opacity,stroke,stroke-opacity,opacity] duration-150"
              />
            )
          })}

          {projectsData.map((project) => {
            const position = POSITIONS[project.id]
            const isActive = project.id === selected
            const isDimmed = dimmed(project.id)
            const label = project.shortName ?? project.name
            return (
              <g
                key={project.id}
                className="cursor-pointer"
                opacity={isDimmed ? 0.25 : 1}
                onMouseEnter={() => setSelected(project.id)}
                onClick={() => setSelected(project.id)}
              >
                <rect
                  x={position.x - 9}
                  y={position.y - 9}
                  width="18"
                  height="18"
                  fill="transparent"
                />
                {isActive && (
                  <line
                    x1={position.x}
                    y1={position.y}
                    x2={position.x}
                    y2={position.y - 26}
                    stroke="var(--accent)"
                    strokeWidth="1"
                  />
                )}
                <rect
                  x={position.x - (isActive ? 5 : 3.5)}
                  y={position.y - (isActive ? 5 : 3.5)}
                  width={isActive ? 10 : 7}
                  height={isActive ? 10 : 7}
                  fill={isActive ? 'var(--accent)' : 'var(--ink)'}
                  fillOpacity={isActive ? 1 : 0.55}
                  className="transition-[fill,fill-opacity,stroke,stroke-opacity,opacity] duration-150"
                />
                <text
                  x={position.x + (position.anchor === 'start' ? 12 : -12)}
                  y={position.y + 4}
                  textAnchor={position.anchor}
                  fill={isActive ? 'var(--ink)' : 'var(--muted)'}
                  fontFamily="var(--font-data-stack)"
                  fontSize="10.5"
                  className="transition-[fill,fill-opacity,stroke,stroke-opacity,opacity] duration-150"
                >
                  {label}
                </text>
                {isActive && (
                  <line
                    x1={position.x + (position.anchor === 'start' ? 12 : -12)}
                    y1={position.y + 9}
                    x2={
                      position.x +
                      (position.anchor === 'start' ? 12 + label.length * 5.6 : -(12 + label.length * 5.6))
                    }
                    y2={position.y + 9}
                    stroke="var(--accent)"
                    strokeWidth="1"
                  />
                )}
              </g>
            )
          })}
        </svg>

        <div className="pointer-events-none absolute right-3 bottom-3 hidden items-center gap-3 md:flex">
          <span className="data-face flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted">
            <span className="size-[6px] bg-accent" aria-hidden="true" /> selected
          </span>
          <span className="data-face flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted">
            <span className="size-[6px] bg-ink/50" aria-hidden="true" /> idle
          </span>
        </div>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {projectsData.map((project) => {
          const isActive = project.id === selected
          const isDimmed = dimmed(project.id)
          return (
            <li key={project.id} className={isDimmed ? 'opacity-40' : ''}>
              <button
                type="button"
                onClick={() => onOpen(project.id)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
              >
                <span className="data-face w-5 text-[11px] text-muted">{project.index}</span>
                <span
                  className={`font-display text-[12px] font-medium ${
                    isActive ? 'text-accent' : 'text-ink'
                  }`}
                >
                  {project.shortName ?? project.name}
                </span>
                <span className="data-face ml-auto text-[11px] uppercase tracking-[0.1em] text-muted">
                  {project.status === 'live' ? 'live' : 'repo'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="hidden border-t border-line md:block">
        <div className="grid gap-0 md:grid-cols-[1.35fr_1fr]">
          <div className="border-b border-line px-4 py-4 md:border-r md:border-b-0">
            <div className="flex items-baseline justify-between gap-4">
              <p className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                {active.index} / {activeDomain?.label}
              </p>
              <p className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                {active.status === 'live' ? 'live' : 'repo only'}
              </p>
            </div>
            <h3 className="mt-2 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">
              {active.name}
            </h3>
            <p className="mt-2 max-w-lg font-display text-[13px] leading-6 text-muted">
              {active.claim}
            </p>
            <button
              type="button"
              onClick={() => onOpen(active.id)}
              className="press mt-4 inline-flex items-center gap-1.5 border border-line px-3 py-2 font-display text-[12px] font-medium text-ink hover:border-accent hover:text-accent"
            >
              Open report
              <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          </div>

          <dl className="divide-y divide-line">
            {active.metrics.slice(0, 3).map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 px-4 py-3">
                <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">
                  {label}
                </dt>
                <dd className="data-face tabular text-right text-[12px] text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
