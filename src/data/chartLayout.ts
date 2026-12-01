import { projectsData } from './projectsData.ts'
import type { DomainId, Project } from '../types/portfolio'

export interface NodePosition {
  x: number
  y: number
  anchor: 'start' | 'end'
}

/**
 * One shared chart layout, so Atlas and Instrument draw the same terrain.
 * Coordinates are in the 760 × 620 chart space.
 */
export const POSITIONS: Record<string, NodePosition> = {
  breakpoint: { x: 122, y: 118, anchor: 'start' },
  'ai-risk-manager': { x: 252, y: 78, anchor: 'start' },
  aegismind: { x: 274, y: 194, anchor: 'start' },
  'codebase-cartographer': { x: 498, y: 92, anchor: 'start' },
  disvent: { x: 642, y: 152, anchor: 'end' },
  'task-scheduler': { x: 606, y: 242, anchor: 'end' },
  chemiverse: { x: 108, y: 412, anchor: 'start' },
  gitpolis: { x: 232, y: 470, anchor: 'start' },
  vocab: { x: 150, y: 552, anchor: 'start' },
  archatlas: { x: 470, y: 432, anchor: 'start' },
  '4xl': { x: 642, y: 472, anchor: 'end' },
  'atlas-intelligence': { x: 574, y: 552, anchor: 'end' },
}

export const CLUSTER_LABELS: Record<DomainId, { x: number; y: number }> = {
  ml: { x: 72, y: 38 },
  data: { x: 432, y: 38 },
  interface: { x: 72, y: 352 },
  systems: { x: 432, y: 352 },
}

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

function toolSet(project: Project) {
  return new Set(project.stack.map(normalizeTool))
}

export interface Edge {
  a: string
  b: string
  shared: number
  path: string
  length: number
}

export function buildEdges(): Edge[] {
  const edges: Edge[] = []
  const seen = new Set<string>()
  const tools = new Map(projectsData.map((project) => [project.id, toolSet(project)]))

  for (let i = 0; i < projectsData.length; i += 1) {
    for (let j = i + 1; j < projectsData.length; j += 1) {
      const first = projectsData[i]
      const second = projectsData[j]
      const sameDomain = first.domain === second.domain
      let shared = 0

      for (const tool of tools.get(first.id) ?? []) {
        if (tools.get(second.id)?.has(tool)) shared += 1
      }

      if (!sameDomain && shared < 2) continue

      const key = [first.id, second.id].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)

      const start = POSITIONS[first.id]
      const end = POSITIONS[second.id]
      const midX = (start.x + end.x) / 2
      const midY = (start.y + end.y) / 2
      const dx = end.x - start.x
      const dy = end.y - start.y
      const length = Math.hypot(dx, dy)
      const bend = sameDomain ? 12 : 26
      const controlX = midX - (dy / length) * bend
      const controlY = midY + (dx / length) * bend

      edges.push({
        a: first.id,
        b: second.id,
        shared,
        path: `M ${start.x} ${start.y} Q ${controlX} ${controlY} ${end.x} ${end.y}`,
        length: Math.round(length * 1.08),
      })
    }
  }

  return edges
}
