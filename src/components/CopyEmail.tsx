import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'

const EMAIL = 'i.mahinigam@gmail.com'

export default function CopyEmail({ className = '' }: { className?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a
        href={`mailto:${EMAIL}`}
        className="press font-display text-[clamp(1.2rem,2.4vw,1.8rem)] font-medium tracking-[-0.03em] underline decoration-line-strong underline-offset-4 hover:text-accent"
      >
        {EMAIL}
      </a>
      <button
        type="button"
        onClick={copy}
        className="press inline-flex items-center gap-1.5 border border-line px-3 py-1.5 font-display text-[12px] font-medium text-muted hover:border-line-strong hover:text-ink"
      >
        {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? 'Email address copied' : ''}
      </span>
    </div>
  )
}
