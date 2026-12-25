import test from 'node:test'
import assert from 'node:assert/strict'
import { domainCounts, domains, featuredProjects, liveCount, projectsData } from '../../src/data/projectsData.ts'
import {
  CHART_SIZE,
  CLUSTER_LABELS,
  POSITIONS,
  STACK_POSITIONS,
  buildEdges,
} from '../../src/data/chartLayout.ts'

test('includes GitPolis, ArchAtlas, Breakpoint and excludes AutoNote and Chemiverse', () => {
  const ids = projectsData.map(({ id }) => id)

  for (const requiredId of ['gitpolis', 'archatlas', 'breakpoint']) {
    assert.equal(ids.includes(requiredId), true, `expected ${requiredId} in projectsData`)
  }
  assert.equal(ids.includes('autonote'), false)
  assert.equal(ids.includes('chemiverse'), false)

  const breakpoint = projectsData.find(({ id }) => id === 'breakpoint')
  if (!breakpoint) {
    assert.fail('expected breakpoint in projectsData')
  }
  assert.equal(breakpoint.name, 'Breakpoint')
  assert.equal(breakpoint.repo, 'https://github.com/mahinigam/breakpoint')
  assert.equal(breakpoint.demo, 'https://mahinigam.github.io/breakpoint/')
  assert.match(breakpoint.utility, /200-feature LightGBM/)
  assert.match(breakpoint.utility, /Grow \/ Hold \/ Restrict/)

  assert.deepEqual(
    projectsData.map(({ index }) => index),
    ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'],
  )
})

test('every project is fully described for both modes', () => {
  for (const project of projectsData) {
    assert.ok(project.claim.length > 20, `${project.id} needs a claim`)
    assert.ok(project.metrics.length >= 3, `${project.id} needs at least three metrics`)
    assert.ok(project.stack.length >= 3, `${project.id} needs a stack`)
    assert.match(project.repo, /^https:\/\/github\.com\/mahinigam\//)
    assert.ok(domains.some((domain) => domain.id === project.domain), `${project.id} has a known domain`)
    assert.equal(typeof project.featured, 'boolean')
    assert.ok(project.figureCaption.length > 2, `${project.id} needs a figure caption`)
  }
})

test('domains, featured picks, and live count agree with the register', () => {
  assert.equal(domains.length, 4)
  assert.equal(featuredProjects.length, 3)
  assert.equal(
    liveCount,
    projectsData.filter((project) => project.status === 'live').length,
  )
  assert.equal(
    domainCounts.reduce((total, domain) => total + domain.count, 0),
    projectsData.length,
  )
  const counts = Object.fromEntries(domainCounts.map((d) => [d.id, d.count]))
  assert.deepEqual(counts, { ml: 3, data: 3, interface: 3, systems: 2 })
  const atlasIntel = projectsData.find(({ id }) => id === 'atlas-intelligence')
  assert.equal(atlasIntel?.domain, 'interface')
})

test('chart layout covers every project and produces weighted shared-tool edges', () => {
  for (const project of projectsData) {
    for (const [label, map] of [
      ['domain', POSITIONS],
      ['stack', STACK_POSITIONS],
    ] as const) {
      const pos = map[project.id]
      assert.ok(pos, `missing ${label} chart position for ${project.id}`)
      assert.ok(pos.x >= 0 && pos.x <= CHART_SIZE.width, `${label} x out of bounds for ${project.id}`)
      assert.ok(pos.y >= 0 && pos.y <= CHART_SIZE.height, `${label} y out of bounds for ${project.id}`)
    }
    assert.ok(CLUSTER_LABELS[project.domain], `missing cluster label for ${project.domain}`)
  }

  const edges = buildEdges()
  assert.ok(edges.length > 0, 'expected at least one shared-tool edge')

  for (const edge of edges) {
    assert.ok(POSITIONS[edge.a], `edge references unknown project ${edge.a}`)
    assert.ok(POSITIONS[edge.b], `edge references unknown project ${edge.b}`)
    assert.equal(edge.sharedTools.length, edge.shared)
    assert.ok(edge.weight === 1 || edge.weight === 2 || edge.weight === 3)
  }
})

test('every project has a bespoke drawn plate', async () => {
  const { FIGURE_IDS } = await import('../../src/components/figures/ids.ts')
  assert.deepEqual(
    [...FIGURE_IDS].sort(),
    projectsData.map(({ id }) => id).sort(),
  )
})
