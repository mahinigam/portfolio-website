export type MetricTuple = readonly [label: string, value: string]

export type Mode = 'atlas' | 'instrument'

export type DomainId = 'ml' | 'data' | 'interface' | 'systems'

export type ProjectStatus = 'live' | 'repo'

export type SchematicKind =
  | 'graph'
  | 'orbital'
  | 'stream'
  | 'upscale'
  | 'ring'
  | 'constellation'
  | 'document'
  | 'queue'

export interface Domain {
  id: DomainId
  label: string
  short: string
  description: string
}

export interface CaseStudyImage {
  src: string
  alt: string
  caption?: string
}

export interface CaseStudy {
  problem: string
  approach: readonly string[]
  evidence: string
  images?: readonly CaseStudyImage[]
}

export interface Project {
  id: string
  index: string
  name: string
  shortName?: string
  claim: string
  type: string
  utility: string
  domain: DomainId
  status: ProjectStatus
  featured: boolean
  stack: readonly string[]
  metrics: readonly MetricTuple[]
  repo: string
  demo?: string
  plate?: string
  plateAlt?: string
  schematic: SchematicKind
  caseStudy?: CaseStudy
}

export interface ModeTransition {
  id: number
  from: Mode
  to: Mode
  x: number
  y: number
}
