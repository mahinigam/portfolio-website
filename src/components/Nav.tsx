import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { useMode } from '../hooks/useMode'
import ModeToggle from './ModeToggle'

const LINKS: Record<string, readonly { id: string; label: string }[]> = {
  atlas: [
    { id: 'work', label: 'Work' },
    { id: 'index', label: 'Index' },
    { id: 'method', label: 'Method' },
    { id: 'contact', label: 'Contact' },
  ],
  instrument: [
    { id: 'top', label: 'Console' },
    { id: 'work', label: 'Systems' },
    { id: 'method', label: 'Doctrine' },
    { id: 'contact', label: 'Contact' },
  ],
}

interface NavProps {
  onNavigate: (sectionId: string) => void
}

export default function Nav({ onNavigate }: NavProps) {
  const [open, setOpen] = useState(false)
  const { mode } = useMode()
  const links = LINKS[mode]
  const atlas = mode === 'atlas'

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

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/92 backdrop-blur-sm">
      <nav
        aria-label="Primary"
        className={`page-shell flex items-center justify-between gap-6 ${atlas ? 'h-14' : 'h-12'}`}
      >
        <button
          type="button"
          onClick={() => go('top')}
          className={`press flex items-center gap-2 ${
            atlas
              ? 'font-display text-[13px] font-semibold tracking-[-0.04em]'
              : 'font-data text-[11px] uppercase tracking-[0.14em]'
          }`}
          aria-label="Mahi Nigam, back to top"
        >
          <span className="grid size-6 place-items-center bg-ink text-[11px] text-bg">MN</span>
          <span className="hidden sm:inline">Mahi Nigam</span>
        </button>

        <div className={`hidden items-center lg:flex ${atlas ? 'gap-7' : 'gap-6'}`}>
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className={
                atlas
                  ? 'press font-display text-[13px] font-medium text-muted hover:text-ink'
                  : 'press font-data text-[11px] uppercase tracking-[0.12em] text-muted hover:text-ink'
              }
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <ModeToggle compact />
          </div>
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
            className="press text-ink lg:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-nav" className="border-t border-line bg-bg lg:hidden">
          <div className="page-shell flex flex-col py-3">
            {links.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className={`press border-b border-line py-4 text-left ${
                  atlas ? 'font-display text-lg font-medium' : 'font-display text-base font-medium'
                }`}
              >
                {link.label}
              </button>
            ))}
            <div className="pt-4">
              <ModeToggle />
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
