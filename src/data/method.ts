export interface MethodNote {
  id: string
  title: string
  body: string
  projectId: string
  evidence: string
}

export const method: readonly MethodNote[] = [
  {
    id: '01',
    title: 'Structure first',
    body:
      'Before a model or a stack, I map the thing: what connects to what, where state lives, which part fails first. Codebase Cartographer and ArchAtlas both began as graphs, not screens.',
    projectId: 'codebase-cartographer',
    evidence: 'Graph of files, symbols, imports, and history',
  },
  {
    id: '02',
    title: 'Price the decision',
    body:
      'A model is only useful if it changes what someone does. Breakpoint replaces an approve/decline threshold with a policy that reports profit and worst-case regret instead of a single accuracy number.',
    projectId: 'breakpoint',
    evidence: 'Grow / Hold / Restrict, stress-tested by scenario',
  },
  {
    id: '03',
    title: 'Make it legible',
    body:
      'A system that cannot be read cannot be trusted. GitPolis and Atlas.Intelligence turn raw activity into a surface you can inspect at a glance, including the parts that are uncertain.',
    projectId: 'gitpolis',
    evidence: 'Deterministic city, map-first signal surface',
  },
]
