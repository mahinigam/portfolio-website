export type MetricTuple = readonly [label: string, value: string]

export interface Project {
  id: string
  index: string
  name: string
  type: string
  utility: string
  stack: readonly string[]
  metrics: readonly MetricTuple[]
  repo: string
  demo?: string
}

export interface SkillDomain {
  number: string
  domain: string
  items: readonly string[]
}

export type SplitMode = 'balanced' | 'aggressive-index' | 'aggressive-canvas'
