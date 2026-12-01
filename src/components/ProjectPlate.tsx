import { useMode } from '../hooks/useMode'
import type { Project } from '../types/portfolio'
import SchematicPlate, { SchematicGlyph } from './SchematicPlate'

interface ProjectPlateProps {
  project: Project
  className?: string
  priority?: boolean
  compact?: boolean
}

export default function ProjectPlate({
  project,
  className = '',
  priority = false,
  compact = false,
}: ProjectPlateProps) {
  const { mode } = useMode()
  const radius = mode === 'instrument' ? 'rounded-[3px]' : ''

  if (compact && !project.plate) {
    return (
      <div className={`relative aspect-[8/5] overflow-hidden bg-surface ${radius} ${className}`}>
        <SchematicGlyph kind={project.schematic} />
      </div>
    )
  }

  return (
    <div className={`relative aspect-[8/5] overflow-hidden bg-surface ${radius} ${className}`}>
      {project.plate ? (
        <img
          src={project.plate}
          alt={project.plateAlt ?? `${project.name} interface`}
          width={1600}
          height={1000}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <SchematicPlate
          kind={project.schematic}
          title={project.name}
          compact={compact}
          figure={project.index}
          className="h-full w-full"
        />
      )}
    </div>
  )
}
