# Mahi Nigam — Portfolio Website

A warm-paper, terminal-inspired single-page portfolio built with **React 19**, **TypeScript**, **Vite 7**, **Tailwind CSS v4**, and **Framer Motion (`LazyMotion`)**.

## Architecture & Features

- **Hero & System Telemetry** (`src/pages/Hero.tsx`): Asymmetric editorial layout with a live `SYS_TELEMETRY // INDEX` panel summarizing shipped systems, domains, and live deployments.
- **Interactive Capability Matrix** (`src/components/SkillsMatrix.tsx`): Domain-filterable skill index with live project counts and an `EVIDENCE_TRACE` bar that cross-links directly to matching projects.
- **Draggable Split-Pane Project Dashboard** (`src/components/ProjectsDashboard.tsx`): 12 curated projects (`01`–`12`) with keyboard-accessible tabs, `Balanced` / `Index` / `Canvas` split modes, and a mobile accordion.
- **Ambient Telemetry** (`src/components/ambient/`): Idle-pausing scroll velocity indicator (`VelocityTimeline`) and runtime counter (`TelemetryLogs`) isolated from the main React tree.
- **Self-Hosted Typography:** Bundled `@fontsource/inter` and local `Monaspace` (`Argon`, `Xenon`, `Krypton`) `.woff2` fonts in `public/fonts/` with zero external font requests.

## Tech Stack

- **Core:** React 19, TypeScript, Vite 7
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), CSS-first `@theme` tokens (`src/index.css`)
- **Motion & Icons:** Framer Motion (`LazyMotion` + `domAnimation`), Lucide React
- **Testing & Quality:** Node Test Runner (`tests/unit/`), Playwright E2E (`tests/e2e/`), ESLint (`typescript-eslint`), GitHub Actions CI
- **Deployment:** Vercel (`vercel.json` security & cache headers, Analytics, Speed Insights)

## Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Run strict TypeScript check (tsc --noEmit)
npm test           # Run unit tests (tests/unit/*.test.ts)
npm run lint       # Run ESLint across TS/JS files
npm run build      # Typecheck and build production bundle to dist/
npm run preview    # Preview production bundle locally
npm run test:e2e   # Run Playwright smoke tests against preview server
```
