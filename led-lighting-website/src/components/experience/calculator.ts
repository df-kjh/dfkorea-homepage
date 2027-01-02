import type { Space } from './experience'

export const examples = {
  parking: {
    name: '지하주차장',
    count: 500,
    watts: 40,
    hours: 24,
    rate: 150,
    active: 30,
    standby: 20,
  },
  building: {
    name: '빌딩 공용부',
    count: 240,
    watts: 35,
    hours: 16,
    rate: 150,
    active: 50,
    standby: 25,
  },
  apartment: {
    name: '아파트 복도',
    count: 300,
    watts: 20,
    hours: 12,
    rate: 150,
    active: 35,
    standby: 20,
  },
} satisfies Record<Space, Conditions & { name: string }>

export const fields = [
  ['count', '조명 수량', '개', 1, 99999, 1],
  ['watts', '조명 1개당 소비전력', 'W', 0.1, 2000, 0.1],
  ['hours', '하루 운영 시간', '시간', 0.1, 24, 0.1],
  ['rate', '전력 단가', '원/kWh', 0.1, 2000, 0.1],
] as const
export const ranges = [
  ['active', '최대 출력으로 켜지는 시간 비율'],
  ['standby', '대기 시 소비전력 비율'],
] as const

type Field = (typeof fields)[number]
type Conditions = Record<Field[0] | (typeof ranges)[number][0], number>
export type Calculation = { count: number; watts: number; savedWon: number }
export const format = new Intl.NumberFormat('ko-KR').format

export function errorFor(value: number, [, , , min, max, step]: Field) {
  // Vue returns an empty string while a number field is being edited.
  if (!Number.isFinite(value) || value < min || value > max)
    return min + '~' + format(max) + ' 사이로 입력해 주세요.'
  if (!Number.isInteger(value * (step === 1 ? 1 : 10)))
    return step === 1 ? '정수로 입력해 주세요.' : '소수 첫째 자리까지 입력해 주세요.'
  return ''
}

export function calculate(values: Conditions) {
  if (
    fields.some((field) => errorFor(values[field[0]], field)) ||
    ranges.some(([key]) => !Number.isFinite(values[key]) || values[key] < 0 || values[key] > 100)
  )
    return null
  const { count, watts, hours, rate, active, standby } = values
  // Compare identical fixtures operated at full power. The standby power fraction is
  // independent of the simulated brightness, which is not a wattage measurement.
  const baseline = (count * watts * hours * 365 * rate) / 1000
  const percent = ((100 - active) * (100 - standby)) / 100
  // Round both bills first so the visible difference matches the estimate exactly.
  const before = Math.round(baseline)
  const after = Math.round(baseline * (1 - percent / 100))
  return { count, watts, before, after, savedWon: before - after, percent }
}
