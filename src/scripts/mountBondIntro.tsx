/* eslint-disable react-refresh/only-export-components */
import { createRoot, type Root } from 'react-dom/client'
import { useCallback, useEffect, useState } from 'react'
import { BondIntro } from '../components/bond-intro/BondIntro'

let root: Root | null = null
let replayCurrent: (() => void) | null = null

function IntroHost({ initialReplay }: { initialReplay: boolean }) {
  const [replayKey, setReplayKey] = useState(0)

  // Stable callbacks: BondIntro resets its completion ref when replayKey
  // changes, and re-running its "not visible" effect on every render would
  // immediately mark the replay as completed before it can be skipped.
  const handleRevealStart = useCallback(() => {
    document.dispatchEvent(new CustomEvent('bondintro:revealstart'))
  }, [])
  const handleComplete = useCallback(() => {
    document.dispatchEvent(new CustomEvent('bondintro:complete'))
  }, [])

  useEffect(() => {
    replayCurrent = () => setReplayKey((value) => value + 1)
    if (initialReplay) {
      // BondIntro reacts to a replayKey transition from 0 -> 1.
      const raf = window.requestAnimationFrame(() => setReplayKey(1))
      return () => {
        window.cancelAnimationFrame(raf)
        replayCurrent = null
      }
    }
    return () => {
      replayCurrent = null
    }
  }, [initialReplay])

  return (
    <BondIntro
      replayKey={replayKey}
      onRevealStart={handleRevealStart}
      onComplete={handleComplete}
    />
  )
}

export function mountBondIntro({ replay = false }: { replay?: boolean } = {}) {
  if (root && replay) {
    replayCurrent?.()
    return
  }
  if (root) return

  const mount = document.getElementById('bond-intro-root') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'bond-intro-root' }))
  root = createRoot(mount)
  if (!replay) document.dispatchEvent(new CustomEvent('bondintro:primed'))
  root.render(<IntroHost initialReplay={replay} />)

  // Keep the black curtain up until the overlay has actually painted.
  const curtain = document.getElementById('intro-curtain')
  if (curtain) {
    let tries = 0
    const waitForOverlay = () => {
      const overlay = document.querySelector('[data-testid="bond-intro-overlay"]')
      if (overlay || tries++ > 30) {
        window.requestAnimationFrame(() => curtain.remove())
      } else {
        window.requestAnimationFrame(waitForOverlay)
      }
    }
    waitForOverlay()
  }
}
