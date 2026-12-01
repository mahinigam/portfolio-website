import { ArrowUpRight } from 'lucide-react'
import type { Project } from '../types/portfolio'

export default function ProjectLinks({ project }: { project: Project }) {
  const labelClass = 'font-display text-[13px] font-medium'

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <a
        href={project.repo}
        target="_blank"
        rel="noreferrer"
        className={`press inline-flex items-center gap-1.5 text-ink hover:text-accent ${labelClass}`}
      >
        Repository
        <ArrowUpRight size={13} aria-hidden="true" />
      </a>
      {project.demo && (
        <a
          href={project.demo}
          target="_blank"
          rel="noreferrer"
          className={`press inline-flex items-center gap-1.5 text-ink hover:text-accent ${labelClass}`}
        >
          Live demo
          <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      )}
    </div>
  )
}
