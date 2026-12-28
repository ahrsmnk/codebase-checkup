import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { availableFromMeminfo, availableFromVmStat, plan, toShell } from '../skills/codebase-checkup/scripts/resources.mjs'

const GB = 1024 ** 3
const script = join(import.meta.dirname, '../skills/codebase-checkup/scripts/resources.mjs')
const agents = (total, available, cores) => plan({ total: total * GB, available: available * GB, cores }).agentsAtOnce

test('the free memory and the cores decide the number of agents', () => {
  assert.equal(agents(64, 50, 16), 8)
  assert.equal(agents(64, 30, 16), 4)
  assert.equal(agents(32, 16, 12), 2)
  assert.equal(agents(256, 200, 32), 8)
  assert.equal(agents(64, 50, 4), 2)
})

test('there is always one agent, also when the memory is full or not known', () => {
  assert.equal(agents(8, 1, 8), 1)
  assert.equal(agents(64, 0.1, 1), 1)
  const unknown = plan({ total: 64 * GB, available: null, cores: 16 })
  assert.equal(unknown.agentsAtOnce, 1)
  assert.equal(unknown.low, true)
})

test('low means that there is no room for one more agent', () => {
  assert.equal(plan({ total: 32 * GB, available: 3 * GB, cores: 12 }).low, true)
  assert.equal(plan({ total: 32 * GB, available: 5 * GB, cores: 12 }).low, false)
})

test('the workers of all agents together fit the cores', () => {
  for (const cores of [1, 2, 4, 12, 16, 64]) {
    const { agentsAtOnce, workersPerCommand } = plan({ total: 256 * GB, available: 200 * GB, cores })
    assert.ok(agentsAtOnce * workersPerCommand <= cores)
  }
})

test('macOS: the file cache is available, the inactive memory of programs is not', () => {
  const text = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                                     1000.
Pages inactive:                               615625.
Pages speculative:                               425.
Pages purgeable:                                 500.
File-backed pages:                              2500.
`
  assert.equal(availableFromVmStat(text), 4000 * 16384)
})

test('Linux: MemAvailable', () => {
  assert.equal(availableFromMeminfo('MemTotal: 200 kB\nMemFree: 10 kB\nMemAvailable:     100 kB\n'), 102400)
})

test('text with a different form is not a number', () => {
  assert.ok(Number.isNaN(availableFromVmStat('')))
  assert.ok(Number.isNaN(availableFromMeminfo('')))
})

test('a shell reads the limits on this computer', () => {
  const folder = mkdtempSync(join(tmpdir(), 'resources-'))
  const env = { ...process.env, GOFLAGS: "-tags='a b'" }
  const result = JSON.parse(execFileSync(process.execPath, [script, folder], { encoding: 'utf8', env }))
  assert.ok(result.agentsAtOnce >= 1)
  const read = execFileSync('sh', ['-c', '. "$1" && printf "%s|%s" "$VITEST_MAX_WORKERS" "$GOFLAGS"', 'sh', result.limitsFile], { encoding: 'utf8' })
  assert.equal(read, `${result.workersPerCommand}|-tags='a b' -p=${result.workersPerCommand}`)
  assert.equal(toShell({ A: "it's" }), "export A='it'\\''s'\n")
})
