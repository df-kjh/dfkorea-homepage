import { describe, expect, it } from 'vitest'
import { calculate, examples } from './calculator'
import { parseSpace } from './experience'

describe('조명 체험', () => {
  it('uses only supported space query values', () => {
    expect(parseSpace('building')).toBe('building')
    expect(parseSpace(['apartment', 'building'])).toBe('parking')
    expect(parseSpace('__proto__')).toBe('parking')
  })
  it.each([
    ['parking', 14716800],
    ['building', 2759400],
    ['apartment', 2049840],
  ] as const)('computes annual savings for %s', (space, amount) => {
    expect(calculate(examples[space])?.savedWon).toBe(amount)
  })
  it('keeps both rounded bills consistent with the quoted saving', () => {
    const result = calculate({
      ...examples.parking,
      count: 3,
      watts: 23.5,
      hours: 8.3,
      rate: 121.7,
    })!
    expect(result.savedWon).toBe(result.before - result.after)
    expect(calculate({ ...examples.apartment, active: 100 })?.savedWon).toBe(0)
    expect(calculate({ ...examples.building, standby: 100 })?.savedWon).toBe(0)
  })
  it.each([
    { count: 0 },
    { count: 1.1 },
    { count: 100000 },
    { hours: 24.1 },
    { watts: 0.15 },
    { rate: NaN },
    { active: 101 },
    { standby: -1 },
  ])('prevents an invalid value from reaching a quote (%j)', (invalid) => {
    expect(calculate({ ...examples.parking, ...invalid })).toBeNull()
  })
})
