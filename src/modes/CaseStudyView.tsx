import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import Metrics from '../components/Metrics'
import ProjectLinks from '../components/ProjectLinks'
import ProjectPlate from '../components/ProjectPlate'
import Reveal from '../components/Reveal'
import { domains, projectsData } from '../data/projectsData'
import { useMode } from '../hooks/useMode'
import type { Project } from '../types/portfolio'

interface CaseStudyViewProps {
  project: Project
  onBack: () => void
  onOpen: (id: string) => void
}

export default function CaseStudyView({ project, onBack, onOpen }: CaseStudyViewProps) {
  const { mode } = useMode()
  const atlas = mode === 'atlas'
  const domain = domains.find((item) => item.id === project.domain)
  const position = projectsData.findIndex((item) => item.id === project.id)
  const prev = projectsData[(position - 1 + projectsData.length) % projectsData.length]
  const next = projectsData[(position + 1) % projectsData.length]

  const label = atlas
    ? 'font-display text-[12px] font-medium text-muted'
    : 'font-data text-[11px] uppercase tracking-[0.14em] text-muted'

  return (
    <article className={atlas ? 'page-shell py-8 md:py-12' : 'page-shell py-6 md:py-10'}>
      <button
        type="button"
        onClick={onBack}
        className={`press inline-flex items-center gap-2 text-muted hover:text-ink ${label}`}
      >
        <ArrowLeft size={14} aria-hidden="true" />
        {atlas ? 'Back to the index' : 'Back to register'}
      </button>

      <header className={atlas ? 'mt-8 md:mt-12' : 'mt-5 border border-line bg-surface'}>
        {atlas ? (
          <>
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
          </>
        ) : (
          <div className="px-4 py-4 md:px-6">
            <div className="flex items-center justify-between gap-4">
              <p className={label}>Report {project.index}</p>
              <p className={`${label} flex items-center gap-1.5`}>
                <span className="size-[6px] bg-accent" aria-hidden="true" />
                {project.status === 'live' ? 'live' : 'repo only'}
              </p>
            </div>
            <h1 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              {project.name}
            </h1>
            <p className="mt-2 max-w-2xl font-display text-[14px] leading-7 text-muted">
              {project.claim}
            </p>
          </div>
        )}
      </header>

      <div className={atlas ? 'mt-8 md:mt-10' : 'mt-5'}>
        <ProjectPlate project={project} priority />
      </div>

      {atlas ? (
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

            {project.caseStudy?.images && (
              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {project.caseStudy.images.map((image) => (
                  <figure key={image.src} className="border border-line">
                    <img
                      src={image.src}
                      alt={image.alt}
                      loading="lazy"
                      decoding="async"
                      className="w-full"
                    />
                    {image.caption && (
                      <figcaption className="border-t border-line px-3 py-2 font-display text-[11px] text-muted">
                        {image.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="border border-line">
              <div className="border-b border-line px-4 py-2.5">
                <p className={label}>Problem</p>
              </div>
              <p className="px-4 py-4 font-display text-[13px] leading-7 text-ink">
                {project.caseStudy?.problem ?? project.utility}
              </p>
            </div>

            <div className="mt-5 border border-line">
              <div className="border-b border-line px-4 py-2.5">
                <p className={label}>Approach</p>
              </div>
              <ol className="divide-y divide-line">
                {(project.caseStudy?.approach ?? [project.utility]).map((step, index) => (
                  <li key={step} className="grid grid-cols-[32px_1fr] gap-3 px-4 py-3">
                    <span className="data-face text-[11px] text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p className="font-display text-[13px] leading-6 text-muted">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            {project.caseStudy?.images && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {project.caseStudy.images.map((image) => (
                  <figure key={image.src} className="border border-line bg-surface">
                    <img
                      src={image.src}
                      alt={image.alt}
                      loading="lazy"
                      decoding="async"
                      className="w-full"
                    />
                    {image.caption && (
                      <figcaption className="data-face border-t border-line px-3 py-2 text-[11px] uppercase tracking-[0.1em] text-muted">
                        {image.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="border border-line bg-surface lg:sticky lg:top-20">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <p className={label}>Telemetry</p>
                <p className={label}>{domain?.short}</p>
              </div>

              <dl className="divide-y divide-line">
                {project.metrics.map(([metricLabel, value]) => (
                  <div key={metricLabel} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
                    <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">
                      {metricLabel}
                    </dt>
                    <dd className="data-face tabular text-right text-[11px] text-ink">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="border-t border-line px-4 py-3">
                <p className={label}>Stack</p>
                <p className="data-face mt-2 text-[11px] uppercase leading-5 tracking-[0.08em] text-muted">
                  {project.stack.join(' · ')}
                </p>
              </div>

              {project.caseStudy?.evidence && (
                <div className="border-t border-line px-4 py-3">
                  <p className={label}>Result</p>
                  <p className="mt-2 font-display text-[12px] leading-6 text-ink">
                    {project.caseStudy.evidence}
                  </p>
                </div>
              )}

              <div className="border-t border-line px-4 py-3">
                <ProjectLinks project={project} />
              </div>
            </div>
          </aside>
        </div>
      )}

      <nav aria-label="Adjacent systems" className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2">
        {[
          { project: prev, direction: 'Previous' as const, icon: ArrowLeft },
          { project: next, direction: 'Next' as const, icon: ArrowRight },
        ].map(({ project: item, direction, icon: Icon }) => (
          <button
            key={direction}
            type="button"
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

      {atlas && (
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
      )}
    </article>
  )
}
