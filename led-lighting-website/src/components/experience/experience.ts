export const spaces = ['parking', 'building', 'apartment'] as const
export type Space = (typeof spaces)[number]

export interface Settings {
  mode: '그룹디밍' | '개별디밍'
  group: number
  standby: number
  bright: number
}

export function parseSpace(query: unknown): Space {
  return spaces.find((space) => space === query) ?? 'parking'
}
