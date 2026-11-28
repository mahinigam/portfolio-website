import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import AmbientShell from './components/ambient/AmbientShell'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProjectsDashboard from './components/ProjectsDashboard'
import SkillsMatrix from './components/SkillsMatrix'
import Hero from './pages/Hero'

function App() {
  const isHosted =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <AmbientShell>
          <Navbar />
          <main>
            <Hero />
            <SkillsMatrix />
            <ProjectsDashboard />
          </main>
          <Footer />
          {isHosted && (
            <>
              <Analytics />
              <SpeedInsights />
            </>
          )}
        </AmbientShell>
      </LazyMotion>
    </MotionConfig>
  )
}

export default App
