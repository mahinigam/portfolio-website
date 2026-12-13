import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import {
  CLUSTER_LABELS,
  POSITIONS,
  buildEdges,
} from '../data/chartLayout'
import { domainCounts, domains, projectsData } from '../data/projectsData'

interface AtlasChartProps {
  onOpen: (id: string) => void
  animateEntrance?: boolean
  revealed?: boolean
}

export default function AtlasChart({
  onOpen,
  animateEntrance = false,
  revealed = true,
}: AtlasChartProps) {
  const defaultProject = projectsData.find((project) => project.featured) ?? projectsData[0]
  const [hovered, setHovered] = useState<string | null>(null)
  const activeId = hovered ?? defaultProject.id
  const active = projectsData.find((project) => project.id === activeId) ?? defaultProject
  const activeDomain = domains.find((domain) => domain.id === active.domain)
  const edges = useMemo(buildEdges, [])

  const preview = (id: string | null) => setHovered(id)
  const holdUntilReveal = animateEntrance && !revealed
  const edgeBaseDelay = animateEntrance ? 360 : 0
  const nodeBaseDelay = animateEntrance ? 420 : 0

  return (
    <div>
      <div className="relative hidden md:block">
        <svg
          viewBox="0 0 760 620"
          role="img"
          aria-label="A chart of twelve systems grouped into four domains, connected by shared tools."
          className="h-auto w-full"
        >
          {edges.map((edge, edgeIndex) => {
            const isActive = edge.a === activeId || edge.b === activeId
            return (
              <path
                key={`${edge.a}-${edge.b}`}
                d={edge.path}
                fill="none"
                stroke={isActive ? 'var(--accent)' : 'var(--ink)'}
                strokeOpacity={holdUntilReveal ? 0 : isActive ? 0.8 : 0.14}
                strokeWidth={isActive ? 1.4 : 1}
                className={holdUntilReveal ? undefined : 'edge-draw'}
                style={
                  holdUntilReveal
                    ? undefined
                    : ({
                        '--edge-length': `${edge.length}`,
                        animationDelay: `${edgeBaseDelay + edgeIndex * 16}ms`,
                      } as CSSProperties)
                }
              />
            )
          })}

          {domainCounts.map((domain, domainIndex) => {
            const position = CLUSTER_LABELS[domain.id]
            return (
              <g
                key={domain.id}
                className={holdUntilReveal ? 'opacity-0' : 'node-in'}
                style={
                  holdUntilReveal
                    ? undefined
                    : { animationDelay: `${nodeBaseDelay + domainIndex * 65}ms` }
                }
              >
                <text
                  x={position.x}
                  y={position.y}
                  fill="var(--muted)"
                  fontFamily="var(--font-display-stack)"
                  fontSize="12"
                  fontWeight="600"
                  letterSpacing="0.02em"
                >
                  {domain.label}
                </text>
                <text
                  x={position.x}
                  y={position.y + 17}
                  fill="var(--muted)"
                  fontFamily="var(--font-display-stack)"
                  fontSize="11"
                >
                  {domain.count} systems
                </text>
              </g>
            )
          })}

          {projectsData.map((project, index) => {
            const position = POSITIONS[project.id]
            const isActive = project.id === activeId
            const label = project.shortName ?? project.name
            return (
              <g
                key={project.id}
                className={holdUntilReveal ? 'opacity-0' : 'node-in'}
                style={
                  holdUntilReveal
                    ? undefined
                    : { animationDelay: `${nodeBaseDelay + index * 45}ms` }
                }
              >
                <circle
                  cx={position.x}
                  cy={position.y}
                  r={isActive ? 8 : 5}
                  fill={isActive ? 'var(--accent)' : 'var(--ink)'}
                  fillOpacity={isActive ? 1 : 0.62}
                  className="transition-[fill,fill-opacity,opacity] duration-200"
                />
                {isActive && (
                  <circle
                    cx={position.x}
                    cy={position.y}
                    r="15"
                    fill="none"
                    stroke="var(--accent)"
                    strokeOpacity="0.32"
                  />
                )}
                <text
                  x={position.x + (position.anchor === 'start' ? 13 : -13)}
                  y={position.y + 4}
                  textAnchor={position.anchor}
                  fill={isActive ? 'var(--ink)' : 'var(--muted)'}
                  fontFamily="var(--font-display-stack)"
                  fontSize="11.5"
                  fontWeight={isActive ? 600 : 400}
                  className="transition-[fill,fill-opacity,opacity] duration-200"
                >
                  {label}
                </text>
              </g>
            )
          })}
        </svg>

        {projectsData.map((project) => {
          const position = POSITIONS[project.id]
          return (
            <button
              key={project.id}
              type="button"
              data-snap-open=""
              aria-label={`Preview ${project.name}`}
              onMouseEnter={() => preview(project.id)}
              onMouseLeave={() => preview(null)}
              onFocus={() => preview(project.id)}
              onBlur={() => preview(null)}
              onClick={() => onOpen(project.id)}
              className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${(position.x / 760) * 100}%`,
                top: `${(position.y / 620) * 100}%`,
              }}
            />
          )
        })}
      </div>

      <div className="flex gap-px overflow-x-auto border border-line bg-line hide-scrollbar md:hidden">
        {projectsData.map((project) => {
          const isActive = project.id === activeId
          return (
            <button
              key={project.id}
              type="button"
              onFocus={() => preview(project.id)}
              onBlur={() => preview(null)}
              onClick={() => preview(project.id)}
              className={`press shrink-0 border-b-2 bg-bg px-3 py-2.5 text-left ${
                isActive ? 'border-accent bg-surface text-ink' : 'border-transparent text-muted'
              }`}
            >
              <span className="block whitespace-nowrap font-display text-[12px] font-medium leading-tight">
                {project.shortName ?? project.name}
              </span>
              <span className="mt-0.5 block whitespace-nowrap font-display text-[11px] text-muted">
                {domains.find((domain) => domain.id === project.domain)?.label}
              </span>
            </button>
          )
        })}
      </div>

      <div
        className="hero-cue mt-6 border-t border-line pt-5"
        style={animateEntrance ? ({ '--cue-delay': '680ms' } as CSSProperties) : undefined}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-display text-[12px] text-muted">
              {activeDomain?.label} · {active.type}
            </p>
            <h3 className="mt-1 font-display text-[24px] font-semibold leading-tight tracking-[-0.03em]">
              {active.name}
            </h3>
            <p className="mt-2 max-w-xl font-text text-[15px] leading-7 text-muted">{active.claim}</p>
          </div>
          <button
            type="button"
            data-snap-open=""
            onClick={() => onOpen(active.id)}
            className="press inline-flex shrink-0 items-center gap-1.5 self-start bg-ink px-4 py-2.5 font-display text-[13px] font-medium text-bg"
          >
            Open plate
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
