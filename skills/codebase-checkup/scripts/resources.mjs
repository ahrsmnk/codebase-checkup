#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { join, relative, resolve } from 'node:path'

const GB = 1024 ** 3
const MOST_AGENTS = 8
const MOST_WORKERS = 4
// An agent itself needs little. This is room for the one build or test run that it can have at a time.
const MEMORY_FOR_ONE_AGENT = 4 * GB
const SMALLEST_RESERVE = 4 * GB
const RESERVED_PART = 0.2

// On macOS, os.freemem() leaves out the file cache, and process.availableMemory() counts memory that programs still use.
export function availableFromVmStat(text) {
  const pageSize = Number(text.match(/page size of (\d+) bytes/)?.[1])
  const pages = (name) => Number(text.match(new RegExp(`^${name}:\\s+(\\d+)`, 'm'))?.[1])
  return (pages('Pages free') + pages('Pages purgeable') + pages('File-backed pages')) * pageSize
}

export function availableFromMeminfo(text) {
  return Number(text.match(/^MemAvailable:\s+(\d+) kB/m)?.[1]) * 1024
}

function availableMemory() {
  if (process.platform === 'darwin') return availableFromVmStat(execFileSync('vm_stat', { encoding: 'utf8' }))
  if (process.platform === 'linux') {
    // In a container, the limit of the container can be smaller than the memory of the computer.
    return Math.min(availableFromMeminfo(readFileSync('/proc/meminfo', 'utf8')), process.availableMemory?.() ?? Infinity)
  }
  return os.freemem()
}

function readComputer() {
  const limit = process.constrainedMemory?.() || Infinity
  const computer = { total: Math.min(os.totalmem(), limit), cores: os.availableParallelism() }
  try {
    const available = availableMemory()
    return { ...computer, available: Number.isFinite(available) ? available : null }
  } catch {
    return { ...computer, available: null }
  }
}

function clamp(value, lowest, highest) {
  return Math.max(lowest, Math.min(highest, Math.floor(value)))
}

function environment(workers) {
  return {
    VITEST_MAX_WORKERS: `${workers}`,
    CARGO_BUILD_JOBS: `${workers}`,
    GOFLAGS: [process.env.GOFLAGS, `-p=${workers}`].filter(Boolean).join(' '),
    GRADLE_OPTS: [process.env.GRADLE_OPTS, '-Dorg.gradle.daemon=false', `-Dorg.gradle.workers.max=${workers}`].filter(Boolean).join(' '),
    // Without these, build servers of .NET stay in memory after the build.
    MSBUILDDISABLENODEREUSE: '1',
    DOTNET_CLI_USE_MSBUILD_SERVER: 'false',
    UseSharedCompilation: 'false'
  }
}

export function plan({ total, available, cores }) {
  const reserve = Math.max(SMALLEST_RESERVE, total * RESERVED_PART)
  const known = available !== null
  const agents = known ? clamp(Math.min((available - reserve) / MEMORY_FOR_ONE_AGENT, cores / 2), 1, MOST_AGENTS) : 1
  const workers = clamp(cores / agents, 1, MOST_WORKERS)
  const inGB = (bytes) => Math.round((bytes / GB) * 10) / 10
  return {
    totalGB: inGB(total),
    availableGB: known ? inGB(available) : 'not known',
    reservedGB: inGB(reserve),
    cores,
    agentsAtOnce: agents,
    workersPerCommand: workers,
    low: !known || available < MEMORY_FOR_ONE_AGENT,
    environment: environment(workers)
  }
}

export function toShell(variables) {
  return Object.entries(variables).map(([name, value]) => `export ${name}='${value.replaceAll("'", "'\\''")}'\n`).join('')
}

function main([workFolder, ...rest]) {
  if (rest.length > 0 || workFolder?.startsWith('-')) {
    console.error(`Usage: ${relative(process.cwd(), process.argv[1])} [<work folder>]`)
    return 2
  }
  const { environment: variables, ...result } = plan(readComputer())
  if (workFolder) {
    result.limitsFile = join(resolve(workFolder), 'limits.sh')
    writeFileSync(result.limitsFile, toShell(variables))
  }
  console.log(JSON.stringify(result, null, 2))
  return 0
}

if (import.meta.filename === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(`error: ${error.message}`)
    process.exitCode = 1
  }
}
