// The base score of CVSS 3.1: https://www.first.org/cvss/v3.1/specification-document, chapter 7 and appendix A.

const WEIGHTS = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
  AC: { L: 0.77, H: 0.44 },
  PR: { N: 0.85, L: 0.62, H: 0.27 },
  UI: { N: 0.85, R: 0.62 },
  S: { U: 0, C: 1 },
  C: { H: 0.56, L: 0.22, N: 0 },
  I: { H: 0.56, L: 0.22, N: 0 },
  A: { H: 0.56, L: 0.22, N: 0 }
}
const PRIVILEGES_WITH_CHANGED_SCOPE = { N: 0.85, L: 0.68, H: 0.5 }

export const VECTOR = /CVSS:3\.1\/[A-Z:/]+/

function roundUp(value) {
  const whole = Math.round(value * 100_000)
  return whole % 10_000 === 0 ? whole / 100_000 : (Math.floor(whole / 10_000) + 1) / 10
}

export function baseScore(vector) {
  const values = Object.fromEntries(vector.split('/').slice(1).map((part) => part.split(':')))
  const names = Object.keys(WEIGHTS)
  if (Object.keys(values).length !== names.length || names.some((name) => !Object.hasOwn(WEIGHTS[name], values[name] ?? ''))) return undefined
  const weight = (name) => WEIGHTS[name][values[name]]
  const changed = values.S === 'C'
  const loss = 1 - (1 - weight('C')) * (1 - weight('I')) * (1 - weight('A'))
  const impact = changed ? 7.52 * (loss - 0.029) - 3.25 * (loss - 0.02) ** 15 : 6.42 * loss
  if (impact <= 0) return 0
  const privileges = changed ? PRIVILEGES_WITH_CHANGED_SCOPE[values.PR] : weight('PR')
  const exploitability = 8.22 * weight('AV') * weight('AC') * privileges * weight('UI')
  return roundUp(Math.min((changed ? 1.08 : 1) * (impact + exploitability), 10))
}

export function rating(score) {
  if (score >= 9) return 'Critical'
  if (score >= 7) return 'High'
  if (score >= 4) return 'Medium'
  return score > 0 ? 'Low' : 'None'
}
