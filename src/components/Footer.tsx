import { ArrowUpRight } from 'lucide-react'
import { BondIntroReplayButton } from './bond-intro/BondIntro'

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/mahinigam' },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/mahinigam' },
  { label: 'Email', href: 'mailto:i.mahinigam@gmail.com' },
] as const

interface FooterProps {
  onReplayIntro?: () => void
}

export default function Footer({ onReplayIntro }: FooterProps) {
  return (
    <footer className="border-t border-line">
      <div className="page-shell py-12 md:py-16">
        <p className="font-display text-[clamp(2.6rem,8vw,7rem)] font-semibold leading-[0.86] tracking-[-0.055em]">
          Mahi Nigam
        </p>

        <div className="mt-8 flex flex-col gap-5 border-t border-line pt-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl font-display text-[12px] leading-6 text-muted">
            © {new Date().getFullYear()} Mahi Nigam. All systems described are real; the diagrams
            are drawn from their data.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                className="press inline-flex items-center gap-1.5 font-display text-[13px] font-medium text-muted hover:text-ink"
              >
                {link.label}
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ))}
            {onReplayIntro && (
              <BondIntroReplayButton
                onReplay={onReplayIntro}
                className="press inline-flex items-center gap-1.5 font-display text-[13px] font-medium text-muted hover:text-ink"
              />
            )}
          </div>
        </div>
      </div>
    </footer>
  )
}
