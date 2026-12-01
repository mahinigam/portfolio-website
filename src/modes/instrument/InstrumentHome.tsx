import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import CopyEmail from '../../components/CopyEmail'
import { domainCounts, domains, liveCount, projectsData } from '../../data/projectsData'
import { method } from '../../data/method'
import type { DomainId } from '../../types/portfolio'
import InstrumentNetwork, { type DomainFilter } from './InstrumentNetwork'

interface InstrumentHomeProps {
  onOpen: (id: string) => void
}

const FILTERS: readonly { id: DomainFilter; label: string }[] = [
  { id: 'all', label: 'all' },
  ...domainCounts.map((domain) => ({ id: domain.id as DomainId, label: domain.short.toLowerCase() })),
]

export default function InstrumentHome({ onOpen }: InstrumentHomeProps) {
  const [filter, setFilter] = useState<DomainFilter>('all')
  const [selectedId, setSelectedId] = useState(
    () => (projectsData.find((project) => project.featured) ?? projectsData[0]).id,
  )

  const rows = filter === 'all' ? projectsData : projectsData.filter((project) => project.domain === filter)
  const selected = projectsData.find((project) => project.id === selectedId) ?? projectsData[0]
  const selectedDomain = domains.find((domain) => domain.id === selected.domain)

  return (
    <>
      <section id="top" className="scroll-mt-14 border-b border-line">
        <div className="page-shell">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line py-2.5">
            <span className="data-face text-[11px] uppercase tracking-[0.16em] text-muted">
              MN <span className="text-ink">/ systems engineer</span>
            </span>
            <span className="data-face hidden text-[11px] uppercase tracking-[0.16em] text-muted sm:inline">
              12 systems · {liveCount} live · 4 domains
            </span>
            <span className="data-face ml-auto hidden text-[11px] uppercase tracking-[0.16em] text-muted md:inline">
              shift + m to switch view
            </span>
          </div>

          <div className="grid gap-8 py-8 lg:grid-cols-12 lg:gap-10 lg:py-12">
            <div className="flex flex-col lg:col-span-5">
              <p className="data-face text-[11px] uppercase tracking-[0.16em] text-accent">
                operational view
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.4rem,4.4vw,4.1rem)] font-semibold leading-[0.98] tracking-[-0.045em]">
                Systems, made legible.
              </h1>
              <p className="mt-5 max-w-md font-display text-[14px] leading-7 text-muted">
                Software engineer working across machine learning, data infrastructure, and
                interface. I build the maps, graphs, and instruments that show what a complex system
                is actually doing.
              </p>

              <div
                role="group"
                aria-label="Filter systems by domain"
                className="mt-7 flex flex-wrap items-center gap-1"
              >
                <span className="data-face mr-2 text-[11px] uppercase tracking-[0.14em] text-muted">
                  domain:
                </span>
                {FILTERS.map((option) => {
                  const active = filter === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(option.id)}
                      className={`press border px-2.5 py-1.5 font-data text-[11px] ${
                        active
                          ? 'border-accent text-accent'
                          : 'border-line text-muted hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>

              <dl className="mt-8 grid grid-cols-3 border-t border-line md:mt-auto">
                <div className="border-r border-line py-3 pr-3">
                  <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">systems</dt>
                  <dd className="data-face tabular mt-1 text-[22px] text-ink">12</dd>
                </div>
                <div className="border-r border-line px-3 py-3">
                  <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">live</dt>
                  <dd className="data-face tabular mt-1 text-[22px] text-ink">{liveCount}</dd>
                </div>
                <div className="px-3 py-3">
                  <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">domains</dt>
                  <dd className="data-face tabular mt-1 text-[22px] text-ink">04</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <InstrumentNetwork onOpen={onOpen} filter={filter} />
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="scroll-mt-14 border-b border-line">
        <div className="page-shell py-10 md:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="data-face text-[11px] uppercase tracking-[0.16em] text-muted">
                master / detail
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-semibold tracking-[-0.035em]">
                The system register
              </h2>
            </div>
            <p className="data-face text-[11px] text-muted">
              {rows.length} of 12 shown · select a row
            </p>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="hidden overflow-x-auto md:block lg:col-span-7">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <caption className="sr-only">All twelve systems with domain, status, and lead metric</caption>
                <thead>
                  <tr className="border-y border-line">
                    {['id', 'system', 'domain', 'status', 'lead metric'].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="data-face px-2 py-2 text-[11px] font-normal uppercase tracking-[0.14em] text-muted first:pl-0 last:pr-0 last:text-right"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((project) => {
                    const active = project.id === selected.id
                    return (
                      <tr
                        key={project.id}
                        onClick={() => setSelectedId(project.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setSelectedId(project.id)
                          }
                        }}
                        tabIndex={0}
                        aria-current={active ? 'true' : undefined}
                        className={`select-line group cursor-pointer border-b border-line transition-colors ${
                          active ? 'bg-raised' : 'hover:bg-surface'
                        }`}
                        data-active={active}
                      >
                        <td className="data-face px-2 py-3 text-[11px] text-muted first:pl-0">
                          {project.index}
                        </td>
                        <td className="px-2 py-3">
                          <span
                            className={`font-display text-[13px] font-medium ${
                              active ? 'text-accent' : 'text-ink'
                            }`}
                          >
                            {project.name}
                          </span>
                        </td>
                        <td className="data-face px-2 py-3 text-[11px] text-muted">
                          {domains.find((domain) => domain.id === project.domain)?.short}
                        </td>
                        <td className="data-face px-2 py-3 text-[11px]">
                          <span className={project.status === 'live' ? 'text-ink' : 'text-muted'}>
                            {project.status === 'live' ? 'live' : 'repo'}
                          </span>
                        </td>
                        <td className="data-face tabular py-3 pr-0 pl-2 text-right text-[11px] text-ink">
                          {project.metrics[0]?.[1] ?? '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line border-y border-line md:hidden">
              {rows.map((project) => {
                const active = project.id === selected.id
                return (
                  <li key={project.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(project.id)}
                      aria-pressed={active}
                      className={`flex w-full flex-col gap-1 px-3 py-3 text-left ${
                        active ? 'bg-raised' : ''
                      }`}
                    >
                      <span className="flex items-baseline gap-2">
                        <span className="data-face text-[11px] text-muted">{project.index}</span>
                        <span
                          className={`font-display text-[13px] font-medium ${
                            active ? 'text-accent' : 'text-ink'
                          }`}
                        >
                          {project.name}
                        </span>
                        <span className="data-face ml-auto text-[11px] uppercase tracking-[0.1em] text-muted">
                          {project.status === 'live' ? 'live' : 'repo'}
                        </span>
                      </span>
                      <span className="data-face flex items-baseline justify-between gap-3 pl-7 text-[11px] text-muted">
                        <span>{domains.find((domain) => domain.id === project.domain)?.label}</span>
                        <span className="tabular text-ink">{project.metrics[0]?.[1] ?? '—'}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <aside className="lg:col-span-5">
              <div className="border border-line bg-surface lg:sticky lg:top-20">
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <span className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                    detail / {selected.index}
                  </span>
                  <span className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                    {selectedDomain?.short} · {selected.status}
                  </span>
                </div>

                <div className="px-4 py-4">
                  <h3 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em]">
                    {selected.name}
                  </h3>
                  <p className="mt-2 font-display text-[13px] leading-6 text-muted">{selected.claim}</p>

                  <dl className="mt-4 divide-y divide-line border-t border-line">
                    {selected.metrics.map(([label, value]) => (
                      <div key={label} className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="data-face text-[11px] uppercase tracking-[0.12em] text-muted">
                          {label}
                        </dt>
                        <dd className="data-face tabular text-right text-[11px] text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <p className="data-face mt-4 text-[11px] uppercase leading-5 tracking-[0.1em] text-muted">
                    {selected.stack.slice(0, 6).join(' · ')}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpen(selected.id)}
                      className="press inline-flex items-center gap-1.5 bg-ink px-3 py-2 font-display text-[12px] font-medium text-bg hover:bg-accent hover:text-accent-ink"
                    >
                      Open report
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                    <a
                      href={selected.repo}
                      target="_blank"
                      rel="noreferrer"
                      className="press data-face inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink"
                    >
                      source
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section id="method" className="scroll-mt-14 border-b border-line">
        <div className="page-shell py-10 md:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="data-face text-[11px] uppercase tracking-[0.16em] text-muted">doctrine</p>
              <h2 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-semibold tracking-[-0.035em]">
                Three rules, applied
              </h2>
            </div>
            <p className="data-face text-[11px] text-muted">each rule cites a shipped system</p>
          </div>

          <ol className="mt-6 border-t border-line">
            {method.map((note) => {
              const project = projectsData.find((item) => item.id === note.projectId)
              return (
                <li
                  key={note.id}
                  className="grid gap-3 border-b border-line py-5 md:grid-cols-[52px_1fr_1.4fr_auto] md:items-start md:gap-6"
                >
                  <span className="data-face text-[11px] text-accent">{note.id}</span>
                  <h3 className="font-display text-[16px] font-medium tracking-[-0.02em]">
                    {note.title}
                  </h3>
                  <p className="font-display text-[12px] leading-6 text-muted">{note.body}</p>
                  {project && (
                    <button
                      type="button"
                      onClick={() => onOpen(project.id)}
                      className="press data-face inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.1em] text-muted hover:text-accent"
                    >
                      {project.shortName ?? project.name}
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section id="contact" className="scroll-mt-14">
        <div className="page-shell py-10 md:py-14">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                channel
              </span>
              <span className="data-face flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink">
                <span className="size-[6px] bg-accent" aria-hidden="true" /> open
              </span>
            </div>

            <div className="grid gap-8 px-4 py-8 md:grid-cols-12 md:px-8 md:py-10">
              <div className="md:col-span-7">
                <h2 className="font-display text-[clamp(2rem,3.4vw,2.8rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
                  Let&apos;s make something legible.
                </h2>
                <p className="mt-4 max-w-lg font-display text-[13px] leading-6 text-muted">
                  If you have a system that needs a map, a model, or a clearer interface, write.
                </p>
                <CopyEmail className="mt-6" />
              </div>

              <dl className="md:col-span-5 md:justify-self-end">
                {[
                  { label: 'github', href: 'https://github.com/mahinigam' },
                  { label: 'linkedin', href: 'https://linkedin.com/in/mahinigam' },
                ].map((link) => (
                  <div key={link.label} className="flex items-baseline justify-between gap-8 border-b border-line py-2.5">
                    <dt className="data-face text-[11px] uppercase tracking-[0.14em] text-muted">
                      {link.label}
                    </dt>
                    <dd>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="press data-face inline-flex items-center gap-1 text-[12px] text-ink hover:text-accent"
                      >
                        /mahinigam
                        <ArrowUpRight size={11} aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
