import { useEffect, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { projectsData } from '../data/projectsData'
import { useDraggableSplit } from '../hooks/useDraggableSplit'
import type { MetricTuple, Project, SplitMode } from '../types/portfolio'

function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap gap-4 font-mono text-[10px] uppercase tracking-[0.18em]">
      <a
        href={project.repo}
        target="_blank"
        rel="noreferrer"
        className="paper-gloss inline-flex items-center gap-2 text-zinc-700 terminal-transition hover:text-terminal-text"
      >
        REPO <ArrowUpRight size={13} />
      </a>
      {project.demo && (
        <a
          href={project.demo}
          target="_blank"
          rel="noreferrer"
          className="paper-gloss inline-flex items-center gap-2 text-zinc-700 terminal-transition hover:text-terminal-text"
        >
          DEMO <ArrowUpRight size={13} />
        </a>
      )}
    </div>
  )
}

function MetricsTable({ metrics }: { metrics: readonly MetricTuple[] }) {
  return (
    <div className="w-full border-y border-terminal-hairline font-mono text-[11px]">
      {metrics.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[0.85fr_1.15fr] border-b border-terminal-hairline last:border-b-0">
          <div className="px-0 py-3 uppercase tracking-[0.18em] text-zinc-600">{label}</div>
          <div className="py-3 text-right text-zinc-800">{value}</div>
        </div>
      ))}
    </div>
  )
}

function BalancedDetail({ project }: { project: Project }) {
  return (
    <m.div
      key={project.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      className="flex min-h-full flex-col justify-between gap-10 p-8 md:p-10 lg:p-12"
    >
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-terminal-hairline pb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-zinc-600">
            {project.index} // {project.type}
          </p>
          <ProjectLinks project={project} />
        </div>
        <h3 className="max-w-3xl text-4xl font-medium tracking-normal text-terminal-text md:text-5xl lg:text-6xl">
          {project.name}
        </h3>
        <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700 md:text-lg md:leading-8">
          {project.utility}
        </p>
      </div>

      <div className="space-y-8">
        <div>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">STACK_TRACE</p>
          <div className="flex flex-wrap gap-2">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="border border-terminal-hairline bg-white/45 px-2.5 py-1 font-mono text-[11px] text-zinc-700"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
        <MetricsTable metrics={project.metrics} />
      </div>
    </m.div>
  )
}

function JsonDetail({ project }: { project: Project }) {
  const payload = {
    equilibrium: 'B',
    compression: 'AGGRESSIVE_INDEX',
    active_project: project,
  }

  return (
    <m.div
      key={`${project.id}-json`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="flex h-full flex-col justify-center p-6 md:p-10"
    >
      <div className="border border-terminal-hairline bg-white p-5 font-mono text-[11px] leading-6 text-zinc-700">
        <div className="mb-4 border-b border-terminal-hairline pb-3 text-[10px] uppercase tracking-[0.22em] text-zinc-600">
          markdown_terminal // compressed detail canvas
        </div>
        <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap break-words">
          {JSON.stringify(payload, null, 2)}
        </pre>
      </div>
    </m.div>
  )
}

function CanvasDetail({ project }: { project: Project }) {
  return (
    <m.div
      key={`${project.id}-canvas`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.36, ease: [0.25, 1, 0.5, 1] }}
      className="flex min-h-full flex-col justify-center gap-12 p-8 md:p-12 lg:p-20"
    >
      <div>
        <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.3em] text-zinc-600">
          EQUILIBRIUM_C // CANVAS_DOMINANT
        </p>
        <h3 className="max-w-5xl text-5xl font-medium tracking-normal text-terminal-text md:text-7xl">
          {project.name}
        </h3>
        <p className="mt-10 max-w-4xl text-xl font-light leading-10 text-zinc-800">
          {project.utility}
        </p>
      </div>

      <div className="grid max-w-5xl gap-10 lg:grid-cols-[0.85fr_1fr]">
        <MetricsTable metrics={project.metrics} />
        <div>
          <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">STACK_TRACE</p>
          <p className="text-base leading-8 text-zinc-700">{project.stack.join(' · ')}</p>
          <div className="mt-8">
            <ProjectLinks project={project} />
          </div>
        </div>
      </div>
    </m.div>
  )
}

function ProjectDetail({ project, mode }: { project: Project; mode: SplitMode }) {
  return (
    <AnimatePresence mode="wait">
      {mode === 'aggressive-index' && <JsonDetail project={project} />}
      {mode === 'aggressive-canvas' && <CanvasDetail project={project} />}
      {mode === 'balanced' && <BalancedDetail project={project} />}
    </AnimatePresence>
  )
}

function DesktopDashboard() {
  const [activeId, setActiveId] = useState<string>(projectsData[0].id)
  const { containerRef, leftWidth, mode, isDragging, beginDrag, nudgeSplit, resetSplit } = useDraggableSplit()
  const activeProject = projectsData.find((project) => project.id === activeId) ?? projectsData[0]

  useEffect(() => {
    const onSelectProject = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      if (detail) setActiveId(detail)
    }
    window.addEventListener('portfolio:select-project', onSelectProject)
    return () => window.removeEventListener('portfolio:select-project', onSelectProject)
  }, [])

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = projectsData[(index + 1) % projectsData.length]
      setActiveId(next.id)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = projectsData[(index - 1 + projectsData.length) % projectsData.length]
      setActiveId(prev.id)
    }
  }

  const handleSeparatorKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      nudgeSplit(-4)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      nudgeSplit(4)
    } else if (event.key === 'Home') {
      event.preventDefault()
      resetSplit()
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative hidden min-h-[680px] overflow-hidden border-y border-terminal-hairline bg-terminal-ink/78 md:block"
    >
      <div
        className="absolute inset-y-0 left-0 overflow-y-auto"
        style={{ width: `${leftWidth}%` }}
      >
        <div className="flex h-full flex-col justify-between p-6 lg:p-8">
          <div>
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-600">
              LEFT_INDEX
            </p>
            <div role="tablist" aria-label="Projects" className="space-y-0.5">
              {projectsData.map((project, index) => {
                const active = project.id === activeId
                return (
                  <button
                    key={project.id}
                    id={`project-tab-${project.id}`}
                    role="tab"
                    aria-selected={active}
                    aria-controls="project-detail-panel"
                    type="button"
                    onMouseEnter={() => setActiveId(project.id)}
                    onClick={() => setActiveId(project.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`grid w-full items-center gap-4 border-b border-terminal-hairline py-2.5 text-left terminal-transition ${
                      mode === 'aggressive-canvas' ? 'grid-cols-1' : 'grid-cols-[36px_1fr]'
                    } ${active ? 'relative paper-glass paper-gloss text-terminal-text' : 'text-zinc-600 hover:text-zinc-800'}`}
                  >
                    <span className="font-mono text-xs tracking-[0.24em]">{project.index}</span>
                    {mode !== 'aggressive-canvas' && (
                      <span className="min-w-0 text-lg font-medium tracking-normal">
                        {project.name}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="font-mono text-[10px] uppercase leading-5 tracking-[0.2em] text-zinc-700">
            {mode === 'balanced' && 'EQUILIBRIUM_A // BALANCED'}
            {mode === 'aggressive-index' && 'EQUILIBRIUM_B // INDEX_HOARD'}
            {mode === 'aggressive-canvas' && 'EQUILIBRIUM_C // CANVAS_HOARD'}
          </div>
        </div>
      </div>

      <button
        type="button"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize project dashboard"
        aria-valuenow={Math.round(leftWidth)}
        aria-valuemin={14}
        aria-valuemax={68}
        onPointerDown={beginDrag}
        onKeyDown={handleSeparatorKeyDown}
        className={`absolute top-0 z-20 h-full w-5 -translate-x-1/2 cursor-col-resize ${
          isDragging ? 'bg-terminal-text/5' : 'bg-transparent'
        }`}
        style={{ left: `${leftWidth}%` }}
      >
        <span
          className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-zinc-500 terminal-transition"
          style={{
            opacity: isDragging ? 0.95 : 0.42,
            boxShadow: isDragging ? '0 0 20px rgba(243, 244, 246, 0.28)' : 'none',
          }}
        />
      </button>

      <div
        id="project-detail-panel"
        role="tabpanel"
        aria-labelledby={`project-tab-${activeProject.id}`}
        className="absolute inset-y-0 right-0 border-l border-terminal-hairline paper-glass"
        style={{ width: `${100 - leftWidth}%` }}
      >
        <ProjectDetail project={activeProject} mode={mode} />
      </div>
    </div>
  )
}

function MobileDashboard() {
  const [activeId, setActiveId] = useState<string>(projectsData[0].id)

  useEffect(() => {
    const onSelectProject = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      if (detail) setActiveId(detail)
    }
    window.addEventListener('portfolio:select-project', onSelectProject)
    return () => window.removeEventListener('portfolio:select-project', onSelectProject)
  }, [])

  return (
    <div className="border-y border-terminal-hairline md:hidden">
      {projectsData.map((project) => {
        const active = project.id === activeId
        return (
          <div key={project.id} className="border-b border-terminal-hairline last:border-b-0">
            <button
              type="button"
              aria-expanded={active}
              onClick={() => setActiveId(active ? '' : project.id)}
              className={`grid w-full grid-cols-[42px_1fr] gap-4 px-0 py-6 text-left terminal-transition ${
                active ? 'relative paper-glass paper-gloss' : ''
              }`}
            >
              <span className="font-mono text-[11px] tracking-[0.24em] text-zinc-600">{project.index}</span>
              <span className="text-lg font-medium text-terminal-text">{project.name}</span>
            </button>
            <AnimatePresence initial={false}>
              {active && (
                <m.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.34, ease: [0.25, 1, 0.5, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-8 pl-[58px] pr-2">
                    <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
                      {project.type}
                    </p>
                    <p className="text-sm leading-7 text-zinc-700">{project.utility}</p>
                    <div className="mt-7">
                      <MetricsTable metrics={project.metrics} />
                    </div>
                    <p className="mt-7 text-sm leading-7 text-zinc-600">{project.stack.join(' · ')}</p>
                    <div className="mt-7">
                      <ProjectLinks project={project} />
                    </div>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

export default function ProjectsDashboard() {
  return (
    <section id="work" className="px-5 py-12 md:px-10 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 md:mb-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-600">
            PROJECT_SHOWCASE
          </p>
        </div>

        <DesktopDashboard />
        <MobileDashboard />
      </div>
    </section>
  )
}
