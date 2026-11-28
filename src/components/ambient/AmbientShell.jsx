import React, { useRef } from 'react'
import { useScrollVelocity } from '../../hooks/useScrollVelocity'
import TelemetryLogs from './TelemetryLogs'
import VelocityTimeline from './VelocityTimeline'

function AmbientTelemetry() {
  const lineRef = useRef(null)
  const isAccelerating = useScrollVelocity(lineRef)

  return (
    <>
      <VelocityTimeline lineRef={lineRef} />
      <TelemetryLogs isAccelerating={isAccelerating} />
    </>
  )
}

export default function AmbientShell({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-terminal-bg text-terminal-text terminal-grid">
      <AmbientTelemetry />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}
