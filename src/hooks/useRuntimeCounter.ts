import { useEffect, useState } from 'react'

export function useRuntimeCounter(): number {
  const [runtime, setRuntime] = useState(0)

  useEffect(() => {
    const startedAt = performance.now()
    let frameId = 0

    const tick = (now: number) => {
      setRuntime((now - startedAt) / 1000)
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [])

  return runtime
}
