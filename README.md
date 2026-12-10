# Mahi Nigam — Systems, made legible

A portfolio of twelve systems, read as an atlas. One editorial surface: a navigable chart, three featured plates, a filterable index, and a page for every system. Each project is drawn from its own data rather than illustrated with stock imagery.

Built with **React 19**, **TypeScript**, **Vite 7**, and **Tailwind CSS v4**. No UI framework, no component library.

## The idea

- **One atlas, not a card grid.** Twelve systems are placed across four domains — intelligence, data, interface, and systems — and connected by the tools they actually share.
- **Every project gets a plate.** Twelve bespoke SVG figures, one per system, drawn from its architecture, metrics, and behaviour. No screenshots standing in for thinking.
- **Every project gets a page.** The same route, `#/work/:id`, works for all twelve. Three featured systems get the full problem / approach / evidence spread; the rest get the plate, metrics, stack, and links.
- **The interface is part of the argument.** A film-style opening, an interactive chart, and a full-page disintegration on project open. All of it respects `prefers-reduced-motion`.

## Features

- **Atlas home** (`src/modes/atlas/AtlasHome.tsx`): chart, featured work, filterable index, method notes, and contact.
- **Navigable chart** (`src/data/chartLayout.ts`): one shared layout; edges are generated from tools the projects actually share.
- **Bespoke plates** (`src/components/figures/`): twelve deterministic SVG figures built from each project's data.
- **Case studies** (`src/modes/CaseStudyView.tsx`): shared route and plate for all twelve; the three featured systems also get a problem / approach / evidence spread.
- **Snap transition** (`src/components/snap-transition/`): opening a project captures the current viewport, then disintegrates it with a WebGL2 particle sweep, Kirby krackle edge, and wind. The snapshot is pre-captured while the page is idle and reused on click.
- **Bond intro** (`src/components/bond-intro/`): a GSAP + Web Audio opening sequence with film grain, a reticle, and an iris reveal. Plays once per tab session, skippable with `Esc`, replayable from the footer.
- **Content model** (`src/data/projectsData.ts`): one source of truth — claim, domain, status, metrics, stack, case study, images, links.
- **Accessibility**: skip link, keyboard-operable chart nodes and index rows, visible focus, contrast-checked muted text, and reduced-motion fallbacks for the intro and the snap.
- **Performance**: the snap capture copies only the style properties the design uses, culls offscreen chunks, and collapses fully above-viewport subtrees into same-size boxes so dense SVG plates are never restyled.

## Routes and flags

| URL | Behaviour |
| --- | --- |
| `/` | Atlas home |
| `/#/work/codebase-cartographer` | Case study for a project |
| `/?skipIntro=true` | Skip the opening sequence |

## Structure

```
src/
  components/
    bond-intro/       GSAP + Web Audio opening sequence
    snap-transition/  viewport capture, style allowlist, WebGL2 disintegration
    figures/          twelve bespoke SVG plates + shared primitives
    AtlasChart.tsx    shared chart layout and node network
    ProjectPlate.tsx  plate wrapper
    Nav.tsx           sticky navigation
    Footer.tsx        contact links and intro replay
  data/               projectsData.ts, chartLayout.ts, method.ts
  hooks/              useRoute.ts
  modes/
    atlas/            AtlasHome
    CaseStudyView.tsx
  types/              portfolio.ts
tests/
  unit/               data, chart, and transition invariants
  e2e/                Playwright flows (desktop + mobile)
```

## Tech stack

- React 19, TypeScript (strict), Vite 7
- Tailwind CSS v4 with CSS-first `@theme` tokens
- GSAP for the opening timeline; everything else is CSS, Canvas 2D, or WebGL2
- `modern-screenshot` for viewport capture
- Self-hosted type: Libre Franklin + Source Serif 4 via `@fontsource`, Monaspace in `public/fonts/`
- Lucide icons
- Testing: Node test runner, Playwright, ESLint
- Deployment: Vercel (Analytics, Speed Insights)

## Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check
npm test           # Unit tests (data, chart, and transition invariants)
npm run lint       # ESLint
npm run build      # Typecheck and build to dist/
npm run preview    # Preview the production build
npm run test:e2e   # Playwright flows (desktop + mobile)
```

## Release 3.2

- **3.2.2:** Made the project-open transition press-synchronous: ignition starts on the press frame and the full sweep completes in under 500 ms with no long tasks. Densified the black ink cloud while keeping the teal rim and bright sparks, and added `?ink=` and `?perf=` tuning hooks.
- **3.2.1:** Removed unused assets, fonts, and dependencies, and replaced the oversized favicon with a square 180×180 icon.
- Refreshed the share card at 1200×630 with the current Atlas identity and a real project plate.
- Made the project-open transition fast on the scrolled index: pre-captured viewport, offscreen culling, and a style-property allowlist.
- Corrected the scrolled snapshot: tall clone + crop, sticky header kept in flow, and pixel-checked alignment.
- Added end-to-end coverage for opening a project from the scrolled index.

See the [v3.2.2 release](https://github.com/mahinigam/portfolio-website/releases/tag/v3.2.2) for the full change set.
