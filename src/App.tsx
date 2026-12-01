import { useCallback, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { BondIntro } from './components/bond-intro/BondIntro'
import { DEFAULT_BOND_INTRO_CONFIG } from './components/bond-intro/bondIntro.config'
import { evaluateIntroGate } from './components/bond-intro/bondIntro.logic'
import Footer from './components/Footer'
import Nav from './components/Nav'
import {
  SnapTransitionProvider,
  useSnapModeTransition,
} from './components/snap-transition/SnapTransitionProvider'
import { useRoute } from './hooks/useRoute'
import CaseStudyView from './modes/CaseStudyView'
import AtlasHome from './modes/atlas/AtlasHome'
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
  const { projectId, openProject, goHome } = useRoute()
  const { triggerSnapTransition } = useSnapModeTransition()
  const [animateReveal, setAnimateReveal] = useState(() => shouldPlayIntroOnMount())
  const [heroRevealed, setHeroRevealed] = useState(() => !shouldPlayIntroOnMount())
  const [introReplayKey, setIntroReplayKey] = useState(0)
  const handleRevealStart = useCallback(() => setHeroRevealed(true), [])
  const openProjectWithSnap = useCallback(
    (id: string) => {
      triggerSnapTransition(() => openProject(id), { windDirection: 'left-to-right' })
    },
    [triggerSnapTransition, openProject],
  )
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

        <main id="main">
          {project ? (
            <CaseStudyView
              project={project}
              onBack={() => goHome('index')}
              onOpen={openProjectWithSnap}
            />
          ) : (
            <AtlasHome onOpen={openProjectWithSnap} />
          )}
        </main>

        <Footer
          onReplayIntro={() => {
            setAnimateReveal(true)
            setHeroRevealed(false)
            setIntroReplayKey((k) => k + 1)
          }}
        />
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
      <Portfolio />
      {isHosted && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </SnapTransitionProvider>
  )
}

export default App
