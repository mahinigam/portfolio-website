import {
  evaluateIntroGate,
  MOBILE_MEDIA_QUERY,
} from '../components/bond-intro/bondIntro.logic'
import { DEFAULT_BOND_INTRO_CONFIG } from '../components/bond-intro/bondIntro.config'

function shouldPlayOnMount(): boolean {
  if (typeof window === 'undefined') return false
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let hasSeenInSession = false
  try {
    hasSeenInSession =
      window.sessionStorage.getItem(DEFAULT_BOND_INTRO_CONFIG.sessionStorageKey) === '1'
  } catch {
    hasSeenInSession = false
  }
  const isMobile =
    window.matchMedia(MOBILE_MEDIA_QUERY).matches ||
    window.matchMedia('(pointer: coarse)').matches

  return evaluateIntroGate(
    {
      prefersReducedMotion,
      searchQuery: window.location.search,
      hasSeenInSession,
      isMobile,
    },
    DEFAULT_BOND_INTRO_CONFIG,
  ).shouldPlay
}

async function loadIntro() {
  const mod = await import('./mountBondIntro')
  return mod.mountBondIntro
}

function clearCurtain(curtain: HTMLElement | null) {
  if (curtain?.isConnected) curtain.remove()
  document.dispatchEvent(new CustomEvent('bondintro:revealstart'))
}

if (shouldPlayOnMount()) {
  // Cover the page immediately so the hero never flashes before the lens mounts.
  const curtain = document.createElement('div')
  curtain.id = 'intro-curtain'
  curtain.setAttribute('aria-hidden', 'true')
  curtain.style.cssText =
    'position:fixed;inset:0;z-index:9998;background:#000;transition:opacity 220ms ease-out;'
  document.body.appendChild(curtain)
  document.dispatchEvent(new CustomEvent('bondintro:primed'))

  void loadIntro()
    .then((mount) => {
      mount({ replay: false })
    })
    .catch(() => {
      clearCurtain(curtain)
    })
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('[data-replay-intro]') : null
  if (!target) return
  void loadIntro()
    .then((mount) => mount({ replay: true }))
    .catch(() => {
      clearCurtain(document.getElementById('intro-curtain'))
    })
})
