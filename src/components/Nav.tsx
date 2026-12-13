import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'

const LINKS: readonly { id: string; label: string }[] = [
  { id: 'work', label: 'Work' },
  { id: 'index', label: 'Index' },
  { id: 'method', label: 'Method' },
  { id: 'contact', label: 'Contact' },
]

interface NavProps {
  onNavigate: (sectionId: string) => void
  animateEntrance?: boolean
  revealed?: boolean
}

export default function Nav({ onNavigate, animateEntrance = false, revealed = true }: NavProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    onNavigate(id)
  }

  const navStage = animateEntrance ? (revealed ? 'revealed' : 'primed') : undefined

  return (
    <header
      data-nav-stage={navStage}
      className={`sticky top-0 z-50 border-b border-line bg-bg/92 backdrop-blur-sm ${
        animateEntrance ? 'nav-cue' : ''
      }`.trim()}
    >
      <nav aria-label="Primary" className="page-shell flex h-14 items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => go('top')}
          className="press flex items-center gap-2 font-display text-[13px] font-semibold tracking-[-0.04em]"
          aria-label="Mahi Nigam, back to top"
        >
          <span className="grid size-6 place-items-center bg-ink text-[11px] text-bg">MN</span>
          <span className="hidden sm:inline">Mahi Nigam</span>
        </button>

        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className="press font-display text-[13px] font-medium text-muted hover:text-ink"
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
            className="press text-ink"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-nav" className="border-t border-line bg-bg lg:hidden">
          <div className="page-shell flex flex-col py-3">
            {LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className="press border-b border-line py-4 text-left font-display text-lg font-medium last:border-b-0"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
