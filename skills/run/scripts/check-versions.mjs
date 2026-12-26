#!/usr/bin/env node
import { resolve } from 'node:path'

const SOURCE = 'https://endoflife.date/api/v1/products'
const DAYS_OF_A_NEAR_END = 183
const MILLISECONDS_PER_DAY = 86_400_000

function findRelease(releases, version) {
  const parts = version.replace(/^v/, '').split('.')
  for (let length = parts.length; length > 0; length -= 1) {
    const release = releases.find(({ name }) => name === parts.slice(0, length).join('.'))
    if (release) return release
  }
  return undefined
}

export function supportStatus(release, today) {
  if (release.isEol) return 'OUT OF SUPPORT'
  if (!release.eolFrom) return 'supported, no end date'
  const daysLeft = (new Date(release.eolFrom) - today) / MILLISECONDS_PER_DAY
  if (daysLeft < 0) return 'OUT OF SUPPORT'
  return daysLeft < DAYS_OF_A_NEAR_END ? 'ENDS IN LESS THAN 6 MONTHS' : 'supported'
}

export function describe(product, version, releases, today) {
  const release = findRelease(releases, version)
  if (!release) return { product, version, status: 'not checked: the source does not know this version' }
  return {
    product,
    version,
    status: supportStatus(release, today),
    supportEnds: release.eolFrom ?? '',
    latestPatch: release.latest?.name ?? '',
    newestRelease: releases[0].name
  }
}

export async function check(argument, { fetchImplementation = fetch, today = new Date() } = {}) {
  const [product, version] = argument.split('=')
  if (!product || !version) return { product: argument, version: '', status: 'not checked: write product=version' }
  try {
    const answer = await fetchImplementation(`${SOURCE}/${encodeURIComponent(product)}/`, { signal: AbortSignal.timeout(15_000) })
    if (!answer.ok) return { product, version, status: `not checked: the source answered ${answer.status}` }
    const { result } = await answer.json()
    return describe(product, version, result.releases, today)
  } catch (error) {
    return { product, version, status: `not checked: ${error.message}` }
  }
}

export function toTable(rows, today) {
  const lines = rows.map((row) =>
    `| ${[row.product, row.version, row.status, row.supportEnds, row.latestPatch, row.newestRelease].map((cell) => cell ?? '').join(' | ')} |`
  )
  return [
    `Source: endoflife.date, ${today.toISOString().slice(0, 10)}`,
    '',
    '| Product | Used | Status | Support ends | Latest patch of this release | Newest release |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...lines
  ].join('\n')
}

if (import.meta.filename === resolve(process.argv[1])) {
  const versions = process.argv.slice(2)
  if (versions.length === 0) {
    console.error('Usage: check-versions.mjs <product>=<version>...')
    process.exitCode = 2
  } else {
    console.log(toTable(await Promise.all(versions.map((version) => check(version))), new Date()))
  }
}
