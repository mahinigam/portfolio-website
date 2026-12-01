/** Plain-TS list so tests can verify coverage without loading JSX. */
export const FIGURE_IDS = [
  'codebase-cartographer',
  'chemiverse',
  'gitpolis',
  'archatlas',
  'breakpoint',
  'disvent',
  '4xl',
  'ai-risk-manager',
  'vocab',
  'aegismind',
  'task-scheduler',
  'atlas-intelligence',
] as const

export type FigureId = (typeof FIGURE_IDS)[number]
