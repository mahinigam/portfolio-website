import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion'
import React from 'react'
import AmbientShell from './components/ambient/AmbientShell'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import ProjectsDashboard from './components/ProjectsDashboard'
import SkillsMatrix from './components/SkillsMatrix'
import Hero from './pages/Hero'

function App() {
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
          <Analytics />
          <SpeedInsights />
        </AmbientShell>
      </LazyMotion>
    </MotionConfig>
  )
}

export default App
