import { useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import AtlasChart from '../../components/AtlasChart'
import CopyEmail from '../../components/CopyEmail'
import Metrics from '../../components/Metrics'
import ProjectLinks from '../../components/ProjectLinks'
import ProjectPlate from '../../components/ProjectPlate'
import Reveal from '../../components/Reveal'
import SectionHeading from '../../components/SectionHeading'
import { domainCounts, domains, featuredProjects, projectsData } from '../../data/projectsData'
import { method } from '../../data/method'
import type { DomainId } from '../../types/portfolio'

interface AtlasHomeProps {
  onOpen: (id: string) => void
  animateEntrance?: boolean
  revealed?: boolean
}

type Filter = 'all' | DomainId

export default function AtlasHome({
  onOpen,
  animateEntrance = false,
  revealed = true,
}: AtlasHomeProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const visible = filter === 'all' ? projectsData : projectsData.filter((project) => project.domain === filter)

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const heroStage = animateEntrance ? (revealed ? 'revealed' : 'primed') : undefined
  const cueStyle = (ms: number): CSSProperties | undefined =>
    animateEntrance ? ({ '--cue-delay': `${ms}ms` } as CSSProperties) : undefined

  return (
    <>
      <section
        id="top"
        data-hero-stage={heroStage}
        className="page-shell scroll-mt-20 pb-12 pt-10 md:pb-5 md:pt-14"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="min-w-0 lg:col-span-6">
            <p
              className="hero-cue font-display text-[13px] font-medium text-muted"
              style={cueStyle(0)}
            >
              Mahi Nigam · Systems engineer
            </p>
            <h1
              className="hero-cue mt-3 font-display text-[clamp(2.6rem,5vw,4.8rem)] font-semibold leading-[0.94] tracking-[-0.055em]"
              style={cueStyle(60)}
            >
              Systems, made legible.
            </h1>
            <p
              className="hero-cue mt-6 max-w-xl font-text text-[18px] leading-8 text-muted md:text-[20px] md:leading-9"
              style={cueStyle(140)}
            >
              Software engineer working across machine learning, data infrastructure, and interface.
              I build the maps, graphs, and instruments that show what a complex system is actually
              doing.
            </p>

            <div
              className="hero-cue mt-8 flex flex-wrap items-center gap-3"
              style={cueStyle(220)}
            >
              <button
                type="button"
                onClick={() => scrollTo('index')}
                className="press bg-ink px-5 py-3 font-display text-[14px] font-medium text-bg hover:bg-accent hover:text-accent-ink"
              >
                Open the index
              </button>
              <button
                type="button"
                onClick={() => scrollTo('work')}
                className="press border border-line px-5 py-3 font-display text-[14px] font-medium text-ink hover:border-line-strong hover:bg-surface"
              >
                Read selected work
              </button>
            </div>

            <p
              className="hero-cue mt-8 font-display text-[12px] text-muted"
              style={cueStyle(280)}
            >
              Twelve systems · Four domains · Five live
            </p>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <AtlasChart
              onOpen={onOpen}
              animateEntrance={animateEntrance}
              revealed={revealed}
            />
          </div>
        </div>
      </section>

      <section id="work" className="page-shell scroll-mt-20 pt-10 pb-16 md:pt-9 md:pb-24">
        <Reveal>
          <SectionHeading
            title="Selected work"
            intro="Three systems that show the range: a code graph, a procedural city, and a credit policy that prices profit instead of a threshold."
          />
        </Reveal>

        <div className="mt-10">
          {featuredProjects.map((project, index) => {
            const domain = domains.find((item) => item.id === project.domain)
            const reverse = index % 2 === 1
            return (
              <Reveal key={project.id} delay={index * 70}>
                <article
                  data-snap-chunk=""
                  className="grid gap-8 border-t border-line py-10 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-14"
                >
                  <div className={`min-w-0 lg:col-span-7 ${reverse ? 'lg:order-2' : ''}`}>
                    <ProjectPlate project={project} />
                  </div>

                  <div className={`min-w-0 lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
                    <p className="font-display text-[12px] text-muted">{domain?.label}</p>
                    <h3 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.4rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
                      {project.name}
                    </h3>
                    <p className="mt-3 max-w-md font-text text-[19px] leading-8 text-ink">
                      {project.claim}
                    </p>
                    <p className="mt-4 font-text text-[16px] leading-7 text-muted">
                      {project.caseStudy?.problem ?? project.utility}
                    </p>

                    <div className="mt-6">
                      <Metrics metrics={project.metrics} />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                      <ProjectLinks project={project} />
                      <button
                        type="button"
                        data-snap-open=""
                        onClick={() => onOpen(project.id)}
                        className="press inline-flex items-center gap-1.5 font-display text-[13px] font-medium text-ink hover:text-accent"
                      >
                        Read the case study
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section id="index" className="page-shell scroll-mt-20 py-16 md:py-24">
        <Reveal>
          <SectionHeading
            title="The index"
            intro="All twelve systems, grouped by the work they do. Select one to read the plate."
          />
        </Reveal>

        <div
          role="group"
          aria-label="Filter the index by domain"
          className="mt-8 flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
            className={`press border px-3 py-1.5 font-display text-[12px] font-medium ${
              filter === 'all'
                ? 'border-transparent bg-ink text-bg'
                : 'border-line text-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            All
          </button>
          {domainCounts.map((domain) => (
            <button
              key={domain.id}
              type="button"
              onClick={() => setFilter(domain.id)}
              aria-pressed={filter === domain.id}
              className={`press border px-3 py-1.5 font-display text-[12px] font-medium ${
                filter === domain.id
                  ? 'border-transparent bg-ink text-bg'
                  : 'border-line text-muted hover:border-line-strong hover:text-ink'
              }`}
            >
              {domain.label} <span className="text-[11px] opacity-70">{domain.count}</span>
            </button>
          ))}
        </div>

        <div className="mt-8 border-t border-line">
          {visible.map((project) => {
            const domain = domains.find((item) => item.id === project.domain)
            return (
              <button
                key={project.id}
                type="button"
                data-snap-chunk=""
                data-snap-open=""
                onClick={() => onOpen(project.id)}
                className="press group grid w-full grid-cols-[72px_1fr_20px] items-center gap-4 border-b border-line py-4 text-left hover:bg-surface md:grid-cols-[140px_1fr_150px_24px] md:gap-6 md:py-5"
              >
                <ProjectPlate project={project} compact className="w-[72px] md:w-[140px]" />
                <span className="min-w-0">
                  <span className="block font-display text-[17px] font-medium tracking-[-0.02em] md:text-[20px]">
                    {project.name}
                  </span>
                  <span className="mt-1 block font-text text-[14px] leading-6 text-muted">
                    {project.claim}
                  </span>
                </span>
                <span className="hidden font-display text-[12px] text-muted md:block">
                  {domain?.label}
                </span>
                <ArrowUpRight
                  size={17}
                  aria-hidden="true"
                  className="text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                />
              </button>
            )
          })}
        </div>
      </section>

      <section id="method" className="page-shell scroll-mt-20 py-16 md:py-24">
        <Reveal>
          <SectionHeading
            title="How I work"
            intro="Three habits that show up across the twelve systems. Each one has a project behind it."
          />
        </Reveal>

        <ol className="mt-10 grid gap-px border-t border-line bg-line md:grid-cols-3">
          {method.map((note, index) => {
            const project = projectsData.find((item) => item.id === note.projectId)
            return (
              <li key={note.id} data-snap-chunk="" className="bg-bg pt-6 pb-2 md:px-6 md:first:pl-0">
                <Reveal delay={index * 60}>
                  <p className="data-face text-[11px] text-accent">{note.id}</p>
                  <h3 className="mt-3 font-display text-[clamp(1.3rem,1.9vw,1.7rem)] font-semibold tracking-[-0.03em]">
                    {note.title}
                  </h3>
                  <p className="mt-3 font-text text-[16px] leading-7 text-muted">{note.body}</p>
                  <p className="mt-4 font-display text-[12px] text-muted">{note.evidence}</p>
                  {project && (
                    <button
                      type="button"
                      data-snap-open=""
                      onClick={() => onOpen(project.id)}
                      className="press mt-4 inline-flex items-center gap-1.5 font-display text-[13px] font-medium hover:text-accent"
                    >
                      {project.name}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </Reveal>
              </li>
            )
          })}
        </ol>
      </section>

      <section id="contact" className="page-shell scroll-mt-20 py-16 md:py-24">
        <Reveal>
          <div className="grid gap-10 border-t border-line pt-10 md:grid-cols-12 md:gap-12">
            <div className="md:col-span-7">
              <h2 className="font-display text-[clamp(2.2rem,4.6vw,4rem)] font-semibold leading-[0.95] tracking-[-0.05em]">
                Let&apos;s make something legible.
              </h2>
              <p className="mt-5 max-w-lg font-text text-[17px] leading-8 text-muted">
                If you have a system that needs a map, a model, or a clearer interface, write.
              </p>
              <CopyEmail className="mt-8" />
            </div>

            <div className="flex flex-col gap-3 md:col-span-5 md:items-end">
              <a
                href="https://github.com/mahinigam"
                target="_blank"
                rel="noreferrer"
                className="press inline-flex items-center gap-1.5 font-display text-[15px] font-medium hover:text-accent"
              >
                GitHub <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              <a
                href="https://linkedin.com/in/mahinigam"
                target="_blank"
                rel="noreferrer"
                className="press inline-flex items-center gap-1.5 font-display text-[15px] font-medium hover:text-accent"
              >
                LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
