import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import Metrics from '../components/Metrics'
import ProjectLinks from '../components/ProjectLinks'
import ProjectPlate from '../components/ProjectPlate'
import Reveal from '../components/Reveal'
import { domains, projectsData } from '../data/projectsData'
import type { Project } from '../types/portfolio'

interface CaseStudyViewProps {
  project: Project
  onBack: () => void
  onOpen: (id: string) => void
}

export default function CaseStudyView({ project, onBack, onOpen }: CaseStudyViewProps) {
  const domain = domains.find((item) => item.id === project.domain)
  const position = projectsData.findIndex((item) => item.id === project.id)
  const prev = projectsData[(position - 1 + projectsData.length) % projectsData.length]
  const next = projectsData[(position + 1) % projectsData.length]

  const label = 'font-display text-[12px] font-medium text-muted'

  return (
    <article className="page-shell py-8 md:py-12">
      <button
        type="button"
        onClick={onBack}
        className={`press inline-flex items-center gap-2 text-muted hover:text-ink ${label}`}
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back to the index
      </button>

      <header className="mt-8 md:mt-12">
        <p className={label}>
          Plate {project.index} · {domain?.label}
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.6rem,5vw,4.4rem)] font-semibold leading-[0.96] tracking-[-0.05em]">
          {project.name}
        </h1>
        <p className="mt-4 max-w-2xl font-text text-[21px] leading-9 text-ink md:text-[25px] md:leading-10">
          {project.claim}
        </p>
        <p className="mt-3 font-display text-[13px] text-muted">{project.type}</p>
      </header>

      <div className="mt-8 md:mt-10">
        <ProjectPlate project={project} />
      </div>

      <div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-12 md:gap-12">
        <aside className="md:col-span-4">
          <div className="md:sticky md:top-20">
            <p className={label}>At a glance</p>
            <dl className="mt-4 border-t border-line">
              <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5">
                <dt className="font-display text-[12px] text-muted">Domain</dt>
                <dd className="font-display text-[13px] font-medium">{domain?.label}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5">
                <dt className="font-display text-[12px] text-muted">Type</dt>
                <dd className="text-right font-display text-[13px] font-medium">{project.type}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5">
                <dt className="font-display text-[12px] text-muted">Status</dt>
                <dd className="font-display text-[13px] font-medium">
                  {project.status === 'live' ? 'Live' : 'Repository'}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <Metrics metrics={project.metrics} variant="rows" />
            </div>

            <p className={`${label} mt-6`}>Stack</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {project.stack.map((item) => (
                <li
                  key={item}
                  className="border border-line px-2 py-1 font-display text-[11px] text-muted"
                >
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <ProjectLinks project={project} />
            </div>
          </div>
        </aside>

        <div className="md:col-span-8">
          <Reveal>
            <section>
              <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">
                The problem
              </h2>
              <p className="mt-4 font-text text-[19px] leading-9">
                {project.caseStudy?.problem ?? project.utility}
              </p>
            </section>
          </Reveal>

          <Reveal delay={60}>
            <section className="mt-10 border-t border-line pt-8">
              <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">
                What I built
              </h2>
              <ol className="mt-4 space-y-4">
                {(project.caseStudy?.approach ?? [project.utility]).map((step, index) => (
                  <li key={step} className="grid grid-cols-[28px_1fr] gap-3">
                    <span className="data-face pt-1 text-[11px] text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p className="font-text text-[17px] leading-8">{step}</p>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>

          {project.caseStudy?.evidence && (
            <Reveal delay={80}>
              <section className="mt-10 border-t border-line pt-8">
                <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Evidence
                </h2>
                <p className="mt-4 max-w-2xl border-l-2 border-accent pl-5 font-text text-[18px] leading-9">
                  {project.caseStudy.evidence}
                </p>
              </section>
            </Reveal>
          )}
        </div>
      </div>

      <nav aria-label="Adjacent systems" className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2">
        {[
          { project: prev, direction: 'Previous' as const, icon: ArrowLeft },
          { project: next, direction: 'Next' as const, icon: ArrowRight },
        ].map(({ project: item, direction, icon: Icon }) => (
          <button
            key={direction}
            type="button"
            data-snap-open=""
            onClick={() => onOpen(item.id)}
            className={`press group bg-bg p-5 text-left hover:bg-surface ${
              direction === 'Next' ? 'sm:text-right' : ''
            }`}
          >
            <span
              className={`${label} inline-flex items-center gap-1.5 ${
                direction === 'Next' ? 'sm:flex-row-reverse' : ''
              }`}
            >
              <Icon size={13} aria-hidden="true" />
              {direction}
            </span>
            <span
              className={`mt-2 block font-display text-[17px] font-medium tracking-[-0.02em] group-hover:text-accent ${
                direction === 'Next' ? 'sm:text-right' : ''
              }`}
            >
              {item.name}
            </span>
          </button>
        ))}
      </nav>

      <div className="mt-10 border-t border-line pt-6">
        <button
          type="button"
          onClick={onBack}
          className="press inline-flex items-center gap-1.5 font-display text-[13px] font-medium text-muted hover:text-accent"
        >
          All twelve plates
          <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}
