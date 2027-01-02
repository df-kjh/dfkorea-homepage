import type { QuoteItem } from '@/types/quote'

export const spaces = {
  parking: { title: '지하주차장', zones: ['A 구역', 'B 구역', 'C 구역'], levels: [80, 40, 20] },
  building: { title: '빌딩 공용부', zones: ['로비', '사무실', '회의실'], levels: [90, 70, 30] },
  apartment: { title: '아파트', zones: ['공동현관', '승강기 홀', '계단실'], levels: [80, 60, 30] },
}

export interface ExperienceConditions {
  space: keyof typeof spaces
  settings: { mode: '그룹디밍' | '개별디밍'; group: number; standby: number; bright: number }
  calc: { count: number; watts: number; savedWon: number } | null
}

export function validCalculation(
  value: ExperienceConditions['calc'],
): value is NonNullable<ExperienceConditions['calc']> {
  return (
    !!value &&
    Number.isInteger(value.count) &&
    value.count >= 1 &&
    value.count <= 99999 &&
    Number.isFinite(value.watts) &&
    value.watts >= 0.1 &&
    value.watts <= 2000 &&
    Number.isFinite(value.savedWon) &&
    value.savedWon >= 0
  )
}

// 체험에서 생성한 행만 갱신한다. 이름이 같은 일반 견적이나 다른 공간의 견적은 유지한다.
export function experienceItem(
  { space, settings, calc }: ExperienceConditions,
  details: {
    project: string
    schedule: string
    memo: string
    levels: number[] | null
  },
  clientId: string,
): QuoteItem | null {
  if (!validCalculation(calc)) return null
  const info = spaces[space]
  const { standby, bright, mode, group } = settings
  const description = [
    mode === '그룹디밍' ? '그룹디밍 · ' + group + '개씩' : '개별디밍',
    '희망 밝기 대기 ' + standby + '% → 감지 ' + bright + '%',
    details.project + ' · ' + details.schedule,
  ]
  const levels = details.levels
  if (levels)
    description.push(
      '킨다 연동 상담 요청 · ' +
        info.zones.map((zone, i) => zone + ' ' + levels[i] + '%').join(' / '),
    )
  if (details.memo.trim()) description.push(details.memo.trim())
  return {
    clientId,
    kind: 'custom',
    name: info.title + ' LED 조명',
    quantity: calc.count,
    power: calc.watts,
    certifications: [],
    options: [],
    attachmentIds: [],
    description: description.join('\n'),
  }
}
