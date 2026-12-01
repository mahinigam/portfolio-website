import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import Footer from './components/Footer'
import { ModeProvider } from './components/ModeProvider'
import Nav from './components/Nav'
import ParticleTransition from './components/ParticleTransition'
import { useMode } from './hooks/useMode'
import { useRoute } from './hooks/useRoute'
import CaseStudyView from './modes/CaseStudyView'
import AtlasHome from './modes/atlas/AtlasHome'
import InstrumentHome from './modes/instrument/InstrumentHome'
import { projectsData } from './data/projectsData'

function Portfolio() {
  const { mode } = useMode()
  const { projectId, openProject, goHome } = useRoute()
  const project = projectId ? projectsData.find((item) => item.id === projectId) : undefined

  return (
    <>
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

      <Footer />
      <ParticleTransition />
      <span aria-live="polite" className="sr-only">
        {mode === 'atlas' ? 'Atlas view' : 'Instrument view'}
      </span>
    </>
  )
}

function App() {
  const isHosted =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'

  return (
    <ModeProvider>
      <Portfolio />
      {isHosted && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </ModeProvider>
  )
}

export default App
