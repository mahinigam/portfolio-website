import { useCallback, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { BondIntro } from './components/bond-intro/BondIntro'
import { DEFAULT_BOND_INTRO_CONFIG } from './components/bond-intro/bondIntro.config'
import { evaluateIntroGate } from './components/bond-intro/bondIntro.logic'
import Footer from './components/Footer'
import { ModeProvider } from './components/ModeProvider'
import Nav from './components/Nav'
import { SnapTransitionProvider } from './components/snap-transition/SnapTransitionProvider'
import { useMode } from './hooks/useMode'
import { useRoute } from './hooks/useRoute'
import CaseStudyView from './modes/CaseStudyView'
import AtlasHome from './modes/atlas/AtlasHome'
import InstrumentHome from './modes/instrument/InstrumentHome'
import { projectsData } from './data/projectsData'

function shouldPlayIntroOnMount(): boolean {
  if (typeof window === 'undefined') return false
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let hasSeenInSession = false
  try {
    hasSeenInSession =
      window.sessionStorage.getItem(DEFAULT_BOND_INTRO_CONFIG.sessionStorageKey) === '1'
  } catch {
    hasSeenInSession = false
  }

  return evaluateIntroGate(
    {
      prefersReducedMotion,
      searchQuery: window.location.search,
      hasSeenInSession,
    },
    DEFAULT_BOND_INTRO_CONFIG,
  ).shouldPlay
}

function Portfolio() {
  const { mode } = useMode()
  const { projectId, openProject, goHome } = useRoute()
  const [animateReveal, setAnimateReveal] = useState(() => shouldPlayIntroOnMount())
  const [heroRevealed, setHeroRevealed] = useState(() => !shouldPlayIntroOnMount())
  const [introReplayKey, setIntroReplayKey] = useState(0)
  const handleRevealStart = useCallback(() => setHeroRevealed(true), [])
  const project = projectId ? projectsData.find((item) => item.id === projectId) : undefined

  const revealClassName = animateReveal
    ? `transition-[transform,opacity] duration-1000 ease-out ${
        heroRevealed ? 'scale-100 opacity-100' : 'scale-[1.035] opacity-90'
      }`
    : undefined

  return (
    <>
      <BondIntro onRevealStart={handleRevealStart} replayKey={introReplayKey} />

      <div className={revealClassName}>
        <a
          href="#main"
          className="press sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:font-display focus:text-[13px] focus:text-bg"
        >
          Skip to content
        </a>

        <Nav onNavigate={goHome} />

        <main id="main" key={mode} className="mode-enter">
          {project ? (
            <CaseStudyView
              project={project}
              onBack={() => goHome(mode === 'atlas' ? 'index' : 'work')}
              onOpen={openProject}
            />
          ) : mode === 'atlas' ? (
            <AtlasHome onOpen={openProject} />
          ) : (
            <InstrumentHome onOpen={openProject} />
          )}
        </main>

        <Footer
          onReplayIntro={() => {
            setAnimateReveal(true)
            setHeroRevealed(false)
            setIntroReplayKey((k) => k + 1)
          }}
        />
        <span aria-live="polite" className="sr-only">
          {mode === 'atlas' ? 'Atlas view' : 'Instrument view'}
        </span>
      </div>
    </>
  )
}

function App() {
  const isHosted =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'

  return (
    <SnapTransitionProvider>
      <ModeProvider>
        <Portfolio />
        {isHosted && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </ModeProvider>
    </SnapTransitionProvider>
  )
}

export default App
