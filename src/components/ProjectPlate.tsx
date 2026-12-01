import type { Project } from '../types/portfolio'
import FigurePlate from './figures/FigurePlate'

interface ProjectPlateProps {
  project: Project
  className?: string
  compact?: boolean
}

export default function ProjectPlate({ project, className = '', compact = false }: ProjectPlateProps) {
  return (
    <>
      <div className={`relative aspect-[8/5] overflow-hidden bg-surface ${className}`}>
        <FigurePlate project={project} compact={compact} className="h-full w-full" />
      </div>
      {!compact && (
        <span className="mt-2 block font-data text-[9px] tracking-[0.02em] text-muted sm:hidden">
          Fig. {project.index} — {project.figureCaption}
        </span>
      )}
    </>
  )
}
