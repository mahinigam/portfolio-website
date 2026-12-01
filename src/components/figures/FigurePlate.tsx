import type { Project } from '../../types/portfolio'
import { FIGURES } from './index'

const INK = 'var(--ink)'
const ACCENT = 'var(--accent)'
const MUTED = 'var(--muted)'
const DATA_FONT = 'var(--font-data-stack)'

interface FigurePlateProps {
  project: Project
  className?: string
  compact?: boolean
}

/**
 * One drawn plate per project. The frame, scale and captions are shared;
 * the drawing itself is keyed by project id so no two systems share a figure.
 */
export default function FigurePlate({ project, className = '', compact = false }: FigurePlateProps) {
  const Figure = FIGURES[project.id]

  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      <svg
        viewBox="0 0 600 400"
        role="img"
        aria-label={`${project.name} — ${project.figureCaption}`}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="fig-hatch-ink" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke={INK} strokeOpacity="0.13" strokeWidth="1" />
          </pattern>
          <pattern id="fig-hatch-accent" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke={ACCENT} strokeOpacity="0.38" strokeWidth="1" />
          </pattern>
          <pattern id="fig-dots" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.85" fill={INK} fillOpacity="0.18" />
          </pattern>
        </defs>

        <rect width="600" height="400" fill="var(--surface)" />
        {Figure ? <Figure /> : null}

        {!compact && (
          <g stroke={INK} strokeOpacity="0.32" strokeWidth="1" fill="none">
            <path d="M20 34 V20 H34" />
            <path d="M566 20 H580 V34" />
            <path d="M580 366 V380 H566" />
            <path d="M34 380 H20 V366" />
          </g>
        )}

        {!compact && (
          <g>
            <line x1="492" y1="368" x2="560" y2="368" stroke={INK} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="492" y1="364" x2="492" y2="372" stroke={INK} strokeOpacity="0.35" strokeWidth="1" />
            <line x1="526" y1="365" x2="526" y2="371" stroke={INK} strokeOpacity="0.25" strokeWidth="1" />
            <line x1="560" y1="364" x2="560" y2="372" stroke={INK} strokeOpacity="0.35" strokeWidth="1" />
            <text
              x="526"
              y="361"
              fill={MUTED}
              fontFamily={DATA_FONT}
              fontSize="7.5"
              textAnchor="middle"
              letterSpacing="0.06em"
            >
              100
            </text>
          </g>
        )}
      </svg>

      {!compact && (
        <>
          <span className="absolute bottom-2 left-2 hidden max-w-[70%] truncate font-data text-[8px] tracking-[0.02em] text-muted sm:bottom-3 sm:left-3 sm:block sm:text-[10px] lg:text-[11px]">
            Fig. {project.index} — {project.figureCaption}
          </span>
          <span className="absolute top-2 right-2 hidden font-data text-[8px] uppercase tracking-[0.08em] text-muted sm:top-3 sm:right-3 sm:block sm:text-[10px] lg:text-[11px]">
            {project.domain}
          </span>
        </>
      )}
    </div>
  )
}
