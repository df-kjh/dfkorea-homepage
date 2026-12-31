// 홈페이지 useLightJourney에 맞춰 각 장면의 시작과 끝에서 속도를 줄인다.
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export function fade(value: number, from: number, to: number) {
  const x = clamp((value - from) / (to - from))
  return x * x * (3 - 2 * x)
}

export function journeyFrame(progress: number) {
  const steps = [1, fade(progress, 0.16, 0.39), fade(progress, 0.61, 0.84)]
  return {
    index: steps.filter((value) => value >= 0.5).length - 1,
    frames: steps.map((mix, i) => {
      const next = steps[i + 1] ?? 0
      // 두 이미지가 겹칠 때도 같은 자리에 설명 문구가 중첩되지 않게 한다.
      return {
        '--mix': mix,
        '--type': fade(mix, 0.5, 0.92) * (1 - fade(next, 0.08, 0.5)),
        '--drift': (1 - mix - next) * 22 + 'px',
        '--push': 1 + 0.085 * fade(progress, i * 0.4 - 0.15, i * 0.4 + 0.42),
      }
    }),
  }
}

export const dimmingModes = ['그룹디밍', '개별디밍'] as const
export type DimmingMode = (typeof dimmingModes)[number]
export const stations = [144, 372, 600, 828, 1056]

export function dimmingFrame(position: number, mode: DimmingMode) {
  const x = 46 + 1108 * clamp((position - 0.055) / 0.79)
  const inside = x >= 258 && x <= 942
  const leaving = x > 942
  const grouped = mode === '그룹디밍'
  // 가운데 세 대만 한 구역으로 묶고, 양쪽은 비교할 수 있게 대기 상태를 유지한다.
  // 이탈 직후 잠시 밝기를 유지한 다음 모두 대기 상태로 돌아간다.
  const strength = fade(x, 258, 298) * (1 - fade(x, 998, 1080))
  const lights = stations.map((center, i) => {
    const local = 1 - fade(Math.abs(x - center), 98, 130)
    return i > 0 && i < 4 ? strength * (grouped ? 1 : local) : 0
  })
  const [phase, message] = inside
    ? [
        '움직임 감지',
        grouped ? '조명 세 대가 함께 밝아집니다.' : '가까운 조명이 순서대로 밝아집니다.',
      ]
    : leaving && x < 1080
      ? ['구역 이탈', '밝기가 서서히 낮아집니다.']
      : [
          '대기',
          leaving ? '다시 낮은 밝기로 돌아왔습니다.' : '움직임을 기다리며 낮은 밝기를 유지합니다.',
        ]
  return { lights, phase, message, walker: walk(x, position) }
}

function walk(x: number, position: number) {
  const stride = (x * Math.PI) / 60
  const bounce = 3 * Math.cos(2 * stride)
  const opacity = fade(position, 0, 0.055) * (1 - fade(position, 0.855, 0.92))
  const limbs = [stride, stride + Math.PI].map((angle) => {
    const step = Math.sin(angle)
    const lift = Math.max(0, Math.cos(angle))
    const ankle = step * 28 - lift * 6
    const foot = -7 - 12 * lift
    return {
      leg: `M0 ${-69 + bounce} L${15 * step + 13 * lift} ${-39 + bounce} L${ankle} ${foot} l9 1`,
      arm: `M0 ${-108 + bounce}l${-12 * step - 3} 21 l${4 - 13 * step} 17`,
    }
  })
  return { x, bounce, opacity, limbs }
}
