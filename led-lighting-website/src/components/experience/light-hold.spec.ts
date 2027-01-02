import { describe, it, expect } from 'vitest'
import { lampBank } from './light-hold'

describe('sensor handover', () => {
  it.each([1, 2, 3])('holds the previous %i lamp(s) for 1000 ms and fades to standby', (size) => {
    const bank = lampBank(6)
    const sample = (zone: number, time: number) =>
      bank.sample(zone, size, 100, 20, time, false, false)
    expect(sample(0, 0)).toBe(false)
    expect(sample(size, 500)).toBe(true)
    expect(sample(size, 1499)).toBe(true)
    expect([...bank.levels.slice(0, size * 2)]).toEqual(Array(size * 2).fill(1))
    sample(size, 1620)
    expect(bank.levels[0]).toBeCloseTo(0.6)
    expect(sample(size, 1740)).toBe(false)
    expect(bank.levels[0]).toBeCloseTo(0.2)
    expect(bank.levels[size]).toBe(1)
  })
  it('retains independent deadlines while scrubbing and cancels a pending release on return', () => {
    const bank = lampBank(6)
    const sample = (zone: number, time: number) => bank.sample(zone, 1, 100, 0, time, true, false)
    sample(0, 0)
    sample(1, 100)
    sample(2, 200)
    expect(sample(2, 1099)).toBe(true)
    expect([...bank.levels]).toEqual([1, 1, 1, 0, 0, 0])
    sample(2, 1100)
    expect([...bank.levels]).toEqual([0, 1, 1, 0, 0, 0])
    sample(1, 1110)
    expect(sample(1, 2110)).toBe(false)
    expect([...bank.levels]).toEqual([0, 1, 0, 0, 0, 0])
  })
  it('does not trigger a release inside a group and clears history on restart or regroup', () => {
    const bank = lampBank(6)
    const sample = (zone: number, size: number, reset = false) =>
      bank.sample(zone, size, 100, 0, 10, false, reset)
    sample(0, 3)
    expect(sample(2, 3)).toBe(false)
    expect(sample(3, 3)).toBe(true)
    expect(sample(0, 3, true)).toBe(false)
    expect([...bank.levels]).toEqual([1, 1, 1, 0, 0, 0])
    expect(sample(4, 2)).toBe(false)
    expect([...bank.levels]).toEqual([0, 0, 0, 0, 1, 1])
  })
})
