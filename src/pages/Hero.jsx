import React from 'react'
import { m } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { projectsData, skillMatrix } from '../data/projectsData'

export default function Hero() {
  const liveDemos = projectsData.filter((project) => Boolean(project.demo))
  const flagship = projectsData[0]

  const jumpToProject = (projectId) => {
    window.dispatchEvent(new CustomEvent('portfolio:select-project', { detail: projectId }))
    document.querySelector('#work')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section id="hero" className="relative px-5 pb-12 pt-24 md:px-10 md:pb-16 md:pt-32">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 lg:grid-cols-[1.3fr_0.9fr] lg:items-end lg:gap-14">
        <div className="space-y-10">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          >
            <h1 className="text-balance text-6xl font-semibold leading-[0.9] tracking-normal text-terminal-text md:text-8xl">
              <span className="block font-xenon text-base font-medium leading-none text-zinc-600 md:text-xl">
                [hi, i&apos;m mahi nigam]
              </span>
              <span className="mt-5 block">mahi nigam</span>
            </h1>

            <p className="mt-7 max-w-2xl text-base font-light leading-8 text-zinc-700 md:text-xl md:leading-9">
              I build deep learning pipelines, high-throughput workflows, and codebase architectures where the interface feels like an instrument: precise, quiet, and engineered to reveal signal.
            </p>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
            className="grid grid-cols-2 gap-px border border-terminal-hairline bg-terminal-hairline font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.72)] sm:grid-cols-4"
          >
            {['ML PIPELINES', 'GRAPH SYSTEMS', 'EVENT FLOWS', 'INTERFACE TOOLS'].map((item) => (
              <div key={item} className="bg-[rgba(247,245,240,0.88)] px-4 py-4 backdrop-blur-[6px]">
                {item}
              </div>
            ))}
          </m.div>
        </div>

        <m.aside
          aria-label="System telemetry summary"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          className="paper-glass border border-terminal-hairline p-6 md:p-7"
        >
          <div className="flex items-center justify-between border-b border-terminal-hairline pb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
            <span>SYS_TELEMETRY // INDEX</span>
            <span className="tabular text-terminal-text">ACTIVE</span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-terminal-hairline border-b border-terminal-hairline py-5">
            <div className="pr-4">
              <div className="tabular text-2xl font-semibold text-terminal-text md:text-3xl">
                {String(projectsData.length).padStart(2, '0')}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                SYSTEMS
              </div>
            </div>
            <div className="px-4">
              <div className="tabular text-2xl font-semibold text-terminal-text md:text-3xl">
                {String(skillMatrix.length).padStart(2, '0')}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                DOMAINS
              </div>
            </div>
            <div className="pl-4">
              <div className="tabular text-2xl font-semibold text-terminal-text md:text-3xl">
                {String(liveDemos.length).padStart(2, '0')}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                LIVE_DEMOS
              </div>
            </div>
          </div>

          <div className="border-b border-terminal-hairline py-4">
            <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
              FEATURED_BUILD
            </div>
            <button
              type="button"
              onClick={() => jumpToProject(flagship.id)}
              className="paper-gloss flex w-full items-center justify-between border border-terminal-hairline bg-white/50 px-3.5 py-2.5 text-left terminal-transition hover:border-terminal-text"
            >
              <div>
                <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-600">
                  {flagship.index} //{' '}
                </span>
                <span className="text-sm font-medium text-terminal-text">{flagship.name}</span>
              </div>
              <ArrowUpRight size={14} className="text-zinc-600" />
            </button>
          </div>

          <div className="pt-4">
            <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
              LIVE_DEPLOYMENTS
            </div>
            <div className="flex flex-wrap gap-2">
              {liveDemos.map((project) => (
                <a
                  key={project.id}
                  href={project.demo}
                  target="_blank"
                  rel="noreferrer"
                  className="paper-gloss inline-flex items-center gap-1.5 border border-terminal-hairline bg-white/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-700 terminal-transition hover:border-terminal-text hover:text-terminal-text"
                >
                  <span>{project.name}</span>
                  <ArrowUpRight size={11} />
                </a>
              ))}
            </div>
          </div>
        </m.aside>
      </div>
    </section>
  )
}
