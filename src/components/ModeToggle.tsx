import type { MouseEvent } from 'react'
import { useMode } from '../hooks/useMode'
import type { Mode } from '../types/portfolio'

const OPTIONS: readonly { id: Mode; label: string }[] = [
  { id: 'atlas', label: 'Atlas' },
  { id: 'instrument', label: 'Instrument' },
]

export default function ModeToggle({ compact = false }: { compact?: boolean }) {
  const { mode, setMode } = useMode()

  const handleClick = (event: MouseEvent<HTMLButtonElement>, next: Mode) => {
    if (next === mode) return
    const rect = event.currentTarget.getBoundingClientRect()
    setMode(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  return (
    <div
      role="group"
      aria-label="View mode"
      className={`inline-flex items-center border border-line ${compact ? 'text-[12px]' : 'text-[13px]'}`}
    >
      {OPTIONS.map((option) => {
        const active = mode === option.id
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            title={`${option.label} view (Shift+M)`}
            onClick={(event) => handleClick(event, option.id)}
            className={`press px-3 py-1.5 font-display font-medium tracking-[-0.01em] ${
              active
                ? 'bg-ink text-bg'
                : 'text-muted hover:bg-surface hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
