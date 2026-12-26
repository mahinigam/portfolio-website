# Mahi Nigam — Systems, made legible

<p align="center">
  <a href="https://portfolio-website-gray-iota-78.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/portfolio-website-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/portfolio-website-light.svg" />
      <img alt="portfolio-website — adaptive editorial SVG plate" src="./assets/portfolio-website-light.svg" width="100%" />
    </picture>
  </a>
</p>

A portfolio of eleven systems, read as an atlas. One editorial surface: a navigable chart, three featured plates, a filterable index, and a page for every system. Each project is drawn from its own data rather than illustrated with stock imagery.

Built with **Astro 7**, **React 19 islands**, **TypeScript**, and **Tailwind CSS v4**. Static HTML first: the home page and all eleven case studies are generated at build time, and JavaScript only loads for the few controls that need it.

## The idea

- **One atlas, not a card grid.** Eleven systems are placed across four domains — intelligence, data, interface, and systems — and connected by the tools they actually share.
- **Every project gets a plate.** Eleven bespoke SVG figures, one per system, drawn from its architecture, metrics, and behaviour. No screenshots standing in for thinking.
- **Every project gets a real page.** `/work/<id>` is a static document for all eleven. Three featured systems get the full problem / approach / evidence spread; the rest get the plate, metrics, stack, and links.
- **The interface is part of the argument.** A three-plane vector cover that scrubs on scroll and native cross-document View Transitions that morph a plate into its case study. All of it respects `prefers-reduced-motion`.

## Features

- **Static-first routes** (`src/pages/index.astro`, `src/pages/work/[id].astro`): case studies render with zero client JavaScript; the home page ships only minimal layout JS.
- **Three-plane parallax cover** (`src/components/site/HeroParallax.astro`): procedural SVG sky/observatory/terraces, a dark foreground ridge and astrolabe frame, a title sandwiched between planes, scroll-driven camera push via CSS `animation-timeline: scroll()`, and fine-pointer drift. Mobile gets an anchored crop of the same vector scene.
- **Native View Transitions**: an inline `@view-transition { navigation: auto; }` opt-in, a paper wipe on `::view-transition-new(root)`, and shared-element names (`plate-<id>`, `title-<id>`) stamped on click before navigation. Speculation Rules prefetch and prerender `/work/*` on Chromium. Old `#/work/<id>` URLs redirect to the new paths.
- **Navigable chart** (`src/components/site/AtlasChart.astro`): one shared layout from `src/data/chartLayout.ts`; edges are generated from tools the projects actually share. Hover/focus updates the readout; mobile gets a selectable strip.
- **Bespoke plates** (`src/components/figures/`): eleven deterministic SVG figures rendered to static HTML at build time.
- **Content model** (`src/data/projectsData.ts`): one source of truth — claim, domain, status, metrics, stack, case study, images, links.
- **Accessibility**: skip link, keyboard-operable chart nodes and index rows, visible focus, contrast-checked muted text, and reduced-motion fallbacks for the hero scrub and view transitions.
- **Performance**: Latin-only self-hosted fonts with preloads, `content-visibility: auto` on below-fold sections, rAF-throttled pointer drift, no canvas or WebGL, and deferred analytics off localhost.

## Routes and flags

| URL | Behaviour |
| --- | --- |
| `/` | Atlas home |
| `/work/codebase-cartographer` | Case study for a project (one static page per system) |
| `/#/work/codebase-cartographer` | Legacy hash URL, redirected to `/work/...` |

## Structure

```
src/
  components/
    figures/          eleven bespoke SVG plates + shared primitives
    site/             Astro components: Header, HeroParallax, AtlasChart, Footer
    Metrics.tsx, ProjectLinks.tsx, ProjectPlate.tsx, SectionHeading.tsx
  data/               projectsData.ts, chartLayout.ts, method.ts
  layouts/Layout.astro  meta, fonts, speculation rules, view transitions, reveal + analytics
  pages/              index.astro, work/[id].astro, 404.astro
  scripts/            magnetic.ts
  types/              portfolio.ts
public/
  fonts/              Latin subsets of Libre Franklin, Source Serif 4, Monaspace Argon
tests/
  unit/               data and chart invariants
  e2e/                Playwright flows (desktop, mobile, no-JS, perf budgets)
```

## Tech stack

- Astro 7 (static output) with React 19 islands and Tailwind CSS v4
- Native CSS View Transitions + Speculation Rules + scroll-driven animations
- Self-hosted type: Libre Franklin, Source Serif 4, Monaspace Argon (`public/fonts/`)
- Lucide icons
- Testing: Node test runner, Playwright, ESLint
- Deployment: Vercel (`cleanUrls`, immutable `/_astro` caching; Analytics and Speed Insights load deferred)

## Scripts

```bash
npm run dev        # Start Astro dev server
npm run typecheck  # Strict TypeScript check
npm test           # Unit tests (data and chart invariants)
npm run lint       # ESLint
npm run build      # Typecheck and build static pages to dist/
npm run preview    # Preview the production build
npm run test:e2e   # Playwright flows (desktop + mobile)
```

## Release notes

See the [releases](https://github.com/mahinigam/portfolio-website/releases) for the full change history.
