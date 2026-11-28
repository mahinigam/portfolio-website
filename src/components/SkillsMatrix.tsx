import { useMemo, useState } from 'react'
import { m } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { projectsData, skillMatrix } from '../data/projectsData'
import type { Project } from '../types/portfolio'

const SKILL_ALIASES: Record<string, readonly string[]> = {
  'Gemini AI': ['gemini'],
  'ONNX Web': ['onnx'],
  'Tailwind CSS': ['tailwind'],
  'Next.js 16': ['next.js'],
}

function matchesSkill(stackEntry: string, skill: string): boolean {
  const entry = stackEntry.toLowerCase()
  const target = skill.toLowerCase()
  if (entry === target) return true
  const aliases = SKILL_ALIASES[skill]
  if (aliases) {
    return aliases.some((alias) => entry.includes(alias))
  }
  return entry.includes(target)
}

function getProjectsForSkill(skill: string): Project[] {
  return projectsData.filter((project) =>
    project.stack.some((entry) => matchesSkill(entry, skill)),
  )
}

export default function SkillsMatrix() {
  const [activeDomain, setActiveDomain] = useState<string>('ALL')
  const [selectedSkill, setSelectedSkill] = useState<string>('Python')
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null)

  const skillEvidence = useMemo(() => {
    const map = new Map<string, Project[]>()
    for (const row of skillMatrix) {
      for (const item of row.items) {
        map.set(item, getProjectsForSkill(item))
      }
    }
    return map
  }, [])

  const focusedSkill = hoveredSkill ?? selectedSkill
  const matchedProjects = skillEvidence.get(focusedSkill) ?? []

  const visibleRows = useMemo(
    () => (activeDomain === 'ALL' ? skillMatrix : skillMatrix.filter((row) => row.number === activeDomain)),
    [activeDomain],
  )

  const jumpToProject = (projectId: string) => {
    window.dispatchEvent(new CustomEvent<string>('portfolio:select-project', { detail: projectId }))
    document.querySelector('#work')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section id="architecture" className="px-5 py-12 md:px-10 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 md:mb-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-600">
            SKILL_INDEX // LIVE_CAPABILITY_MATRIX
          </p>

          <div
            role="group"
            aria-label="Filter skill domains"
            className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]"
          >
            <button
              type="button"
              onClick={() => setActiveDomain('ALL')}
              aria-pressed={activeDomain === 'ALL'}
              className={`border px-2.5 py-1 terminal-transition ${
                activeDomain === 'ALL'
                  ? 'border-terminal-text bg-terminal-text text-terminal-bg'
                  : 'border-terminal-hairline text-zinc-600 hover:border-terminal-line hover:text-terminal-text'
              }`}
            >
              ALL
            </button>
            {skillMatrix.map((row) => {
              const active = activeDomain === row.number
              return (
                <button
                  key={row.number}
                  type="button"
                  onClick={() => setActiveDomain(active ? 'ALL' : row.number)}
                  aria-pressed={active}
                  className={`border px-2.5 py-1 terminal-transition ${
                    active
                      ? 'border-terminal-text bg-terminal-text text-terminal-bg'
                      : 'border-terminal-hairline text-zinc-600 hover:border-terminal-line hover:text-terminal-text'
                  }`}
                >
                  {row.number}
                </button>
              )
            })}
          </div>
        </div>

        <div className="border-y border-terminal-hairline">
          {visibleRows.map((row, index) => (
            <m.div
              key={row.domain}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ delay: index * 0.08, duration: 0.6, ease: [0.25, 1, 0.5, 1] }}
              className="grid gap-5 border-b border-terminal-hairline py-7 last:border-b-0 md:grid-cols-[0.35fr_0.85fr_2fr] md:items-start"
            >
              <div className="pt-1 font-mono text-[11px] tracking-[0.24em] text-zinc-600">{row.number}</div>
              <div className="pt-1 font-mono text-[12px] font-semibold tracking-[0.22em] text-terminal-text">
                / {row.domain}
              </div>
              <div className="flex flex-wrap gap-2">
                {row.items.map((item) => {
                  const count = skillEvidence.get(item)?.length ?? 0
                  const isFocused = focusedSkill === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onMouseEnter={() => setHoveredSkill(item)}
                      onMouseLeave={() => setHoveredSkill(null)}
                      onFocus={() => setHoveredSkill(item)}
                      onBlur={() => setHoveredSkill(null)}
                      onClick={() => setSelectedSkill(item)}
                      aria-pressed={selectedSkill === item}
                      className={`paper-gloss inline-flex items-center gap-2 border px-3 py-1.5 text-sm terminal-transition ${
                        isFocused
                          ? 'border-terminal-text bg-white/70 text-terminal-text'
                          : 'border-terminal-hairline bg-transparent text-zinc-700 hover:border-terminal-line hover:text-terminal-text'
                      }`}
                    >
                      <span>{item}</span>
                      <span className="tabular font-mono text-[10px] tracking-[0.14em] text-zinc-600">
                        {String(count).padStart(2, '0')}
                      </span>
                    </button>
                  )
                })}
              </div>
            </m.div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 border-b border-terminal-hairline pb-6 md:flex-row md:items-center md:justify-between">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
            EVIDENCE_TRACE //{' '}
            <span className="font-semibold text-terminal-text">{focusedSkill}</span>{' '}
            ({matchedProjects.length} {matchedProjects.length === 1 ? 'PROJECT' : 'PROJECTS'})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {matchedProjects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => jumpToProject(project.id)}
                className="inline-flex items-center gap-1.5 border border-terminal-hairline bg-white/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-700 terminal-transition hover:border-terminal-text hover:text-terminal-text"
              >
                <span className="text-zinc-600">{project.index}</span>
                <span>{project.name}</span>
                <ArrowUpRight size={11} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
