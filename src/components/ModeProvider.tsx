import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Mode, ModeTransition } from '../types/portfolio'
import {
  ModeContext,
  MODE_QUERY_KEY,
  MODE_STORAGE_KEY,
  isMode,
  readInitialMode,
  type ModeContextValue,
  type ModeOrigin,
} from '../hooks/modeContext'

const THEME_COLOR: Record<Mode, string> = {
  atlas: '#ECEBE7',
  instrument: '#171719',
}

function writeModeToDom(mode: Mode) {
  const root = document.documentElement
  root.dataset.mode = mode
  root.style.colorScheme = mode === 'atlas' ? 'light' : 'dark'

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = THEME_COLOR[mode]
}

function writeModeToUrl(mode: Mode) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.set(MODE_QUERY_KEY, mode)
  window.history.replaceState(window.history.state, '', url)
}

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>(readInitialMode)
  const [transition, setTransition] = useState<ModeTransition | null>(null)
  const modeRef = useRef(mode)
  const transitionId = useRef(0)

  const setMode = useCallback((next: Mode, origin?: ModeOrigin) => {
    const current = modeRef.current
    if (next === current) return

    modeRef.current = next
    setModeState(next)
    transitionId.current += 1
    setTransition({
      id: transitionId.current,
      from: current,
      to: next,
      x: origin?.x ?? window.innerWidth / 2,
      y: origin?.y ?? window.innerHeight / 2,
    })

    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next)
    } catch {
      // Storage can be unavailable in private modes.
    }
  }, [])

  const toggleMode = useCallback(
    (origin?: ModeOrigin) => {
      setMode(modeRef.current === 'atlas' ? 'instrument' : 'atlas', origin)
    },
    [setMode],
  )

  useEffect(() => {
    writeModeToDom(mode)
    writeModeToUrl(mode)
  }, [mode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key.toLowerCase() !== 'm') return

      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
        return
      }

      event.preventDefault()
      toggleMode()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleMode])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => {
      let stored: string | null = null
      try {
        stored = window.localStorage.getItem(MODE_STORAGE_KEY)
      } catch {
        // Ignore storage failures.
      }
      if (isMode(stored)) return
      setMode(event.matches ? 'instrument' : 'atlas')
    }

    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [setMode])

  const value = useMemo<ModeContextValue>(
    () => ({ mode, transition, setMode, toggleMode }),
    [mode, transition, setMode, toggleMode],
  )

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>
}
