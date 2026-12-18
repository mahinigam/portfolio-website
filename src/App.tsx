import { useCallback, useEffect, useRef, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { BondIntro } from './components/bond-intro/BondIntro'
import { DEFAULT_BOND_INTRO_CONFIG } from './components/bond-intro/bondIntro.config'
import { evaluateIntroGate, isMobileViewport } from './components/bond-intro/bondIntro.logic'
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
      isMobile: isMobileViewport(),
    },
    DEFAULT_BOND_INTRO_CONFIG,
  ).shouldPlay
}

function Portfolio() {
  const { projectId, openProject, goHome } = useRoute()
  const { triggerSnapTransition } = useSnapModeTransition()
  const [animateReveal, setAnimateReveal] = useState(() => shouldPlayIntroOnMount())
  const [heroRevealed, setHeroRevealed] = useState(() => !shouldPlayIntroOnMount())
  const [revealSettled, setRevealSettled] = useState(() => !shouldPlayIntroOnMount())
  const [introReplayKey, setIntroReplayKey] = useState(0)
  const settleTimerRef = useRef<number | null>(null)
  const replayResetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
      if (replayResetTimerRef.current !== null) window.clearTimeout(replayResetTimerRef.current)
    }
  }, [])

  const handleRevealStart = useCallback(() => {
    setHeroRevealed(true)
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null
      setRevealSettled(true)
    }, 1850)
  }, [])

  const handleReplayIntro = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
    if (replayResetTimerRef.current !== null) {
      window.clearTimeout(replayResetTimerRef.current)
    }
    setIntroReplayKey((k) => k + 1)
    // Wait until the cinema fade-to-black covers the viewport before silently
    // priming the hero at the top of the page so the replay iris unveils it fresh.
    replayResetTimerRef.current = window.setTimeout(() => {
      replayResetTimerRef.current = null
      setAnimateReveal(true)
      setHeroRevealed(false)
      setRevealSettled(false)
      if (projectId) {
        goHome()
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
    }, 360)
  }, [goHome, projectId])

  const openProjectWithSnap = useCallback(
    (id: string) => {
      triggerSnapTransition(() => openProject(id), { windDirection: 'left-to-right' })
    },
    [triggerSnapTransition, openProject],
  )
  const project = projectId ? projectsData.find((item) => item.id === projectId) : undefined

  // Apply a subtle cinema dolly-settle strictly to <main> during the handoff,
  // then remove the transform once settled so sticky/fixed geometry stays pure.
  const mainMotionStyle =
    animateReveal && !revealSettled
      ? {
          transform: heroRevealed ? 'scale(1)' : 'scale(1.028)',
          transformOrigin: '50% 42vh',
          transition: 'transform 1650ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform',
        }
      : undefined

  return (
    <>
      <BondIntro onRevealStart={handleRevealStart} replayKey={introReplayKey} />

      <div>
        <a
          href="#main"
          className="press sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:font-display focus:text-[13px] focus:text-bg"
        >
          Skip to content
        </a>

        <Nav
          onNavigate={goHome}
          animateEntrance={animateReveal && !revealSettled}
          revealed={heroRevealed}
        />

        <main id="main" style={mainMotionStyle}>
          {project ? (
            <CaseStudyView
              project={project}
              onBack={() => goHome('index')}
              onOpen={openProjectWithSnap}
            />
          ) : (
            <AtlasHome
              onOpen={openProjectWithSnap}
              animateEntrance={animateReveal}
              revealed={heroRevealed}
            />
          )}
        </main>

        <Footer onReplayIntro={handleReplayIntro} />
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
