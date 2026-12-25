import { projectsData } from './projectsData.ts'
import type { DomainId, Project } from '../types/portfolio'

export interface NodePosition {
  x: number
  y: number
  anchor: 'start' | 'end'
}

export type ChartLens = 'domain' | 'stack'

export const CHART_SIZE = { width: 760, height: 620 } as const
export const CHART_CENTER = { x: 380, y: 310 } as const
export const CHART_RINGS = [105, 195, 265] as const

/**
 * Radial astrolabe coordinates grouped by domain sector.
 * Coordinates are in the 760 × 620 chart space centered at (380, 310).
 */
export const DOMAIN_POSITIONS: Record<string, NodePosition> = {
  // NW — Intelligence (3)
  'ai-risk-manager': { x: 245, y: 125, anchor: 'end' },
  breakpoint: { x: 142, y: 205, anchor: 'end' },
  aegismind: { x: 292, y: 222, anchor: 'end' },
  // NE — Data (3)
  'codebase-cartographer': { x: 472, y: 214, anchor: 'start' },
  disvent: { x: 562, y: 144, anchor: 'start' },
  'task-scheduler': { x: 618, y: 238, anchor: 'start' },
  // SW — Interface (3)
  'atlas-intelligence': { x: 288, y: 392, anchor: 'end' },
  gitpolis: { x: 184, y: 422, anchor: 'end' },
  vocab: { x: 224, y: 526, anchor: 'end' },
  // SE — Systems (2)
  archatlas: { x: 492, y: 406, anchor: 'start' },
  '4xl': { x: 584, y: 484, anchor: 'start' },
}

/** Backwards-compatible alias for the default domain lens. */
export const POSITIONS: Record<string, NodePosition> = DOMAIN_POSITIONS

/**
 * Concentric stack-centrality orbits:
 * inner ring = multi-domain hubs, middle ring = bridges, outer ring = specialists.
 */
export const STACK_POSITIONS: Record<string, NodePosition> = {
  // Inner orbit (r ≈ 105) — highest cross-project overlap
  'codebase-cartographer': { x: 380, y: 205, anchor: 'start' },
  'atlas-intelligence': { x: 485, y: 310, anchor: 'start' },
  gitpolis: { x: 380, y: 415, anchor: 'start' },
  aegismind: { x: 275, y: 310, anchor: 'end' },
  // Middle orbit (r ≈ 195) — strong partial bridges
  disvent: { x: 518, y: 172, anchor: 'start' },
  archatlas: { x: 564, y: 374, anchor: 'start' },
  '4xl': { x: 494, y: 468, anchor: 'start' },
  'ai-risk-manager': { x: 222, y: 192, anchor: 'end' },
  'task-scheduler': { x: 222, y: 426, anchor: 'end' },
  // Outer orbit (r ≈ 265) — focused / standalone stacks
  breakpoint: { x: 122, y: 254, anchor: 'end' },
  vocab: { x: 380, y: 575, anchor: 'start' },
}

export const CLUSTER_LABELS: Record<DomainId, { x: number; y: number; anchor: 'start' | 'end' }> = {
  ml: { x: 64, y: 46, anchor: 'start' },
  data: { x: 696, y: 46, anchor: 'end' },
  interface: { x: 64, y: 564, anchor: 'start' },
  systems: { x: 696, y: 564, anchor: 'end' },
}

export const ORBIT_LABELS: readonly { label: string; y: number }[] = [
  { label: 'Core stack', y: 205 - 12 },
  { label: 'Bridges', y: 115 - 8 },
  { label: 'Specialists', y: 45 - 6 },
]

export function normalizeTool(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+v?\d+(\.\d+)*.*$/, '')
    .replace(/[^a-z0-9.+#]/g, '')
    .replace('scikitlearn', 'sklearn')
    .replace('three.js', 'three')
    .replace('next.js', 'next')
    .replace('tailwindcss', 'tailwind')
    .replace('typesafejev', 'jev')
    .replace('onnxruntimeweb', 'onnx')
    .replace('gemini', 'gemini')
}

const TOOL_DISPLAY_LABELS: Record<string, string> = {
  next: 'Next.js',
  react: 'React',
  typescript: 'TypeScript',
  python: 'Python',
  fastapi: 'FastAPI',
  pydantic: 'Pydantic',
  gemini: 'Gemini',
  redis: 'Redis',
  vite: 'Vite',
  tailwind: 'Tailwind',
  duckdb: 'DuckDB',
  streamlit: 'Streamlit',
  shap: 'SHAP',
  lightgbm: 'LightGBM',
  three: 'Three.js',
  sklearn: 'Scikit-learn',
}

function formatToolLabel(normalized: string, fallback: string) {
  return TOOL_DISPLAY_LABELS[normalized] ?? fallback.replace(/\s+v?\d+(\.\d+)*.*$/, '')
}

function toolMap(project: Project) {
  const map = new Map<string, string>()
  for (const raw of project.stack) {
    const key = normalizeTool(raw)
    if (!map.has(key)) map.set(key, formatToolLabel(key, raw))
  }
  return map
}

export interface Edge {
  a: string
  b: string
  shared: number
  sharedTools: string[]
  sameDomain: boolean
  weight: 1 | 2 | 3
  path: string
  length: number
}

export function computeEdgeCurve(start: NodePosition, end: NodePosition, sameDomain: boolean) {
  const midX = (start.x + end.x) / 2
  const midY = (start.y + end.y) / 2
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy) || 1
  const bend = sameDomain ? 14 : 24
  const controlX = midX - (dy / length) * bend
  const controlY = midY + (dx / length) * bend

  return {
    path: `M ${start.x} ${start.y} Q ${controlX.toFixed(1)} ${controlY.toFixed(1)} ${end.x} ${end.y}`,
    length: Math.round(length * 1.08),
  }
}

export function buildEdges(positions: Record<string, NodePosition> = POSITIONS): Edge[] {
  const edges: Edge[] = []
  const seen = new Set<string>()
  const tools = new Map(projectsData.map((project) => [project.id, toolMap(project)]))

  for (let i = 0; i < projectsData.length; i += 1) {
    for (let j = i + 1; j < projectsData.length; j += 1) {
      const first = projectsData[i]
      const second = projectsData[j]
      const sameDomain = first.domain === second.domain
      const firstTools = tools.get(first.id) ?? new Map<string, string>()
      const secondTools = tools.get(second.id) ?? new Map<string, string>()
      const sharedTools: string[] = []

      for (const [key, label] of firstTools.entries()) {
        if (secondTools.has(key)) sharedTools.push(label)
      }

      const shared = sharedTools.length
      if (!sameDomain && shared < 2) continue

      const key = [first.id, second.id].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)

      const start = positions[first.id]
      const end = positions[second.id]
      const curve = computeEdgeCurve(start, end, sameDomain)
      const weight: 1 | 2 | 3 = shared >= 4 ? 3 : shared >= 2 ? 2 : 1

      edges.push({
        a: first.id,
        b: second.id,
        shared,
        sharedTools,
        sameDomain,
        weight,
        path: curve.path,
        length: curve.length,
      })
    }
  }

  return edges
}
