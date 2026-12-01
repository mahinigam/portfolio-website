import { createContext } from 'react'
import type { Mode, ModeTransition } from '../types/portfolio'

export interface ModeOrigin {
  x: number
  y: number
}

export interface ModeContextValue {
  mode: Mode
  transition: ModeTransition | null
  setMode: (mode: Mode, origin?: ModeOrigin) => void
  toggleMode: (origin?: ModeOrigin) => void
}

export const ModeContext = createContext<ModeContextValue | null>(null)

export const MODE_STORAGE_KEY = 'mn.mode'
export const MODE_QUERY_KEY = 'mode'

export function isMode(value: string | null | undefined): value is Mode {
  return value === 'atlas' || value === 'instrument'
}

export function readInitialMode(): Mode {
  if (typeof document === 'undefined') return 'atlas'

  const fromDom = document.documentElement.dataset.mode
  if (isMode(fromDom)) return fromDom

  if (typeof window !== 'undefined') {
    const fromQuery = new URLSearchParams(window.location.search).get(MODE_QUERY_KEY)
    if (isMode(fromQuery)) return fromQuery

    try {
      const stored = window.localStorage.getItem(MODE_STORAGE_KEY)
      if (isMode(stored)) return stored
    } catch {
      // Storage can be unavailable in private modes.
    }

    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'instrument'
  }

  return 'atlas'
}
