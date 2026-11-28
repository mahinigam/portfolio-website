import type { RefObject } from 'react'

interface VelocityTimelineProps {
  lineRef: RefObject<HTMLDivElement | null>
}

export default function VelocityTimeline({ lineRef }: VelocityTimelineProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed right-0 top-0 z-40 h-dvh w-6">
      <div className="absolute right-0 top-0 h-full w-[3px] bg-zinc-200/50" />
      <div
        ref={lineRef}
        className="absolute right-0 top-0 w-[3px]"
        style={{
          backgroundColor: '#00A8A8',
          height: '0%',
          opacity: 0.5,
          boxShadow: '0 0 20px rgba(0, 168, 168, 0.2)',
        }}
      />
    </div>
  )
}
