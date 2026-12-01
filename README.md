# Mahi Nigam — Portfolio

One portfolio, two lenses. The same twelve shipped systems are rendered as a printed **Atlas** (editorial, cartographic, bone-and-vermilion) and as an **Instrument** (dark, operational, tabular), switchable in one click without changing the content.

Built with **React 19**, **TypeScript**, **Vite 7**, and **Tailwind CSS v4**. No UI framework, no animation library.

## The idea

- **Atlas** is how you *read* the work: a chart of twelve systems as territories, three featured plates, and an index.
- **Instrument** is how you *work* the work: a live node network, a master–detail system register, and a mission-report case study.
- Mode changes the lens, never the content. Same claims, same metrics, same copy — only composition, type, colour, and interaction change.

A custom particle transition plays on every switch: stippled ink on bone when moving to Atlas, amber scan streaks when moving to Instrument. It is drawn on a canvas from the click origin, respects `prefers-reduced-motion`, and lasts ~1.1s.

## Features

- **Dual-mode theming** via `data-mode` on `<html>` and CSS custom properties (`src/index.css`).
- **Mode persistence**: `localStorage` (`mn.mode`), deep-link (`?mode=atlas|instrument`), `Shift+M`, and OS colour-scheme default — resolved before first paint to avoid a flash.
- **Navigable chart** (`src/data/chartLayout.ts`): one shared layout for both modes; edges are generated from tools the projects actually share. Atlas draws labelled links over an SVG; Instrument draws a grid and node network.
- **Case studies** (`src/modes/CaseStudyView.tsx`): shared route `#/work/:id`, editorial spread in Atlas, report layout in Instrument.
- **Real imagery**: live captures of GitPolis, Breakpoint, 4XL, Atlas.Intelligence, and ArchAtlas, plus Breakpoint's own evaluation charts. Projects without a runnable UI get annotated schematics drawn from their data.
- **Accessibility**: skip link, keyboard-operable chart nodes and register rows, `aria-pressed` mode control, visible focus, contrast-checked muted text, reduced-motion fallbacks.
- **Content model** (`src/data/projectsData.ts`): one source of truth — claim, domain, status, metrics, stack, case study, images, links.

## Structure

```
src/
  data/           projectsData.ts, chartLayout.ts, method.ts
  modes/
    atlas/        AtlasHome
    instrument/   InstrumentHome, InstrumentNetwork
    CaseStudyView.tsx
  components/     Nav, Footer, ModeProvider, ModeToggle, ParticleTransition,
                  AtlasChart, Metrics, ProjectPlate, ProjectLinks, SchematicPlate,
                  SectionHeading, Reveal, CopyEmail
  hooks/          modeContext.ts, useMode.ts, useRoute.ts
  types/          portfolio.ts
```

## Tech stack

- React 19, TypeScript (strict), Vite 7
- Tailwind CSS v4 with CSS-first `@theme` tokens
- Self-hosted `@fontsource` type: Libre Franklin + Source Serif 4 (Atlas), Public Sans (Instrument), Monaspace (`public/fonts/`) for figures and code
- Lucide icons
- Testing: Node test runner, Playwright, ESLint
- Deployment: Vercel (Analytics, Speed Insights)

## Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check
npm test           # Unit tests (data and chart invariants)
npm run lint       # ESLint
npm run build      # Typecheck and build to dist/
npm run preview    # Preview the production build
npm run test:e2e   # Playwright smoke tests (desktop + mobile)
```
