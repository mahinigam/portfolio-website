import { useRef, type ReactNode } from 'react'
import { useScrollVelocity } from '../../hooks/useScrollVelocity'
import TelemetryLogs from './TelemetryLogs'
import VelocityTimeline from './VelocityTimeline'

function AmbientTelemetry() {
  const lineRef = useRef<HTMLDivElement | null>(null)
  const isAccelerating = useScrollVelocity(lineRef)

  return (
    <>
      <VelocityTimeline lineRef={lineRef} />
      <TelemetryLogs isAccelerating={isAccelerating} />
    </>
  )
}

interface AmbientShellProps {
  children: ReactNode
}

export default function AmbientShell({ children }: AmbientShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-terminal-bg text-terminal-text terminal-grid">
      <AmbientTelemetry />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}
