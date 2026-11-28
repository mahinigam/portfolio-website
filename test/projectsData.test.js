import test from 'node:test'
import assert from 'node:assert/strict'
import { projectsData } from '../src/data/projectsData.js'

test('includes Chemiverse, GitPolis, ArchAtlas, Breakpoint and excludes AutoNote', () => {
  const ids = projectsData.map(({ id }) => id)

  for (const requiredId of ['chemiverse', 'gitpolis', 'archatlas', 'breakpoint']) {
    assert.equal(ids.includes(requiredId), true, `expected ${requiredId} in projectsData`)
  }
  assert.equal(ids.includes('autonote'), false)

  const breakpoint = projectsData.find(({ id }) => id === 'breakpoint')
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
