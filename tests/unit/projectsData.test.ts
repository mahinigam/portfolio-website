import test from 'node:test'
import assert from 'node:assert/strict'
import { projectsData, skillMatrix } from '../../src/data/projectsData.ts'

test('includes Chemiverse, GitPolis, ArchAtlas, Breakpoint and excludes AutoNote', () => {
  const ids = projectsData.map(({ id }) => id)

  for (const requiredId of ['chemiverse', 'gitpolis', 'archatlas', 'breakpoint']) {
    assert.equal(ids.includes(requiredId), true, `expected ${requiredId} in projectsData`)
  }
  assert.equal(ids.includes('autonote'), false)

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
    ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'],
  )
})

test('skillMatrix entries are backed by projectsData stacks', () => {
  assert.equal(skillMatrix.length, 4)
  const aliases: Record<string, readonly string[]> = {
    'Gemini AI': ['gemini'],
    'ONNX Web': ['onnx'],
    'Tailwind CSS': ['tailwind'],
    'Next.js 16': ['next.js'],
  }
  for (const row of skillMatrix) {
    for (const skill of row.items) {
      const matched = projectsData.some((p) =>
        p.stack.some((entry) => {
          const e = entry.toLowerCase()
          const s = skill.toLowerCase()
          return e === s || e.includes(s) || (aliases[skill]?.some((a) => e.includes(a)) ?? false)
        }),
      )
      assert.equal(matched, true, `expected skill "${skill}" to match at least one project`)
    }
  }
})
