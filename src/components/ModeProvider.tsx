import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { Mode } from '../types/portfolio'
import {
  ModeContext,
  MODE_QUERY_KEY,
  MODE_STORAGE_KEY,
  isMode,
  readInitialMode,
  type ModeContextValue,
} from '../hooks/modeContext'
import { createParticleMask } from './particleMask'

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
  const modeRef = useRef(mode)
  const pendingModeRef = useRef<Mode | null>(null)
  const transitionId = useRef(0)
  const viewTransitionRef = useRef<ViewTransition | null>(null)

  const setMode = useCallback((next: Mode) => {
    if (next === modeRef.current || next === pendingModeRef.current) return

    const root = document.documentElement
    const finishModeUpdate = () => {
      pendingModeRef.current = null
      modeRef.current = next
      flushSync(() => {
        setModeState(next)
        writeModeToDom(next)
        writeModeToUrl(next)
      })

      try {
        window.localStorage.setItem(MODE_STORAGE_KEY, next)
      } catch {
        // Storage can be unavailable in private modes.
      }
    }

    const viewTransitionDocument = document
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || !viewTransitionDocument.startViewTransition) {
      finishModeUpdate()
      return
    }

    viewTransitionRef.current?.skipTransition()
    viewTransitionRef.current = null
    root.removeAttribute('data-mode-transition')
    root.style.removeProperty('--mode-transition-mask')

    const id = ++transitionId.current
    pendingModeRef.current = next
    root.dataset.modeTransition = String(id)
    root.style.setProperty(
      '--mode-transition-mask',
      createParticleMask(window.innerWidth, window.innerHeight, undefined, id),
    )

    let activeTransition: ViewTransition
    try {
      activeTransition = viewTransitionDocument.startViewTransition(finishModeUpdate)
    } catch (error) {
      root.removeAttribute('data-mode-transition')
      root.style.removeProperty('--mode-transition-mask')
      console.error('Could not start the mode transition.', error)
      finishModeUpdate()
      return
    }

    viewTransitionRef.current = activeTransition
    const cleanup = () => {
      if (viewTransitionRef.current !== activeTransition) return false
      viewTransitionRef.current = null
      root.removeAttribute('data-mode-transition')
      root.style.removeProperty('--mode-transition-mask')
      return true
    }
    void activeTransition.finished.then(cleanup, (error: unknown) => {
      if (!cleanup()) return
      console.error('The mode transition did not finish cleanly.', error)
      if (modeRef.current !== next) finishModeUpdate()
    })
  }, [])

  const toggleMode = useCallback(
    () => setMode(modeRef.current === 'atlas' ? 'instrument' : 'atlas'),
    [setMode],
  )

  useEffect(() => {
    return () => {
      const activeTransition = viewTransitionRef.current
      viewTransitionRef.current = null
      activeTransition?.skipTransition()
      document.documentElement.removeAttribute('data-mode-transition')
      document.documentElement.style.removeProperty('--mode-transition-mask')
    }
  }, [])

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
    () => ({ mode, setMode, toggleMode }),
    [mode, setMode, toggleMode],
  )

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>
}
