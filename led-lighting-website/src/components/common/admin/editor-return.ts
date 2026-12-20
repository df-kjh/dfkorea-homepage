import type { LocationQuery } from 'vue-router'

// 목록의 검색·페이지 조건을 그대로 돌려주되 편집기 전용 from 값은 제거한다.
export function editorReturn(query: LocationQuery, fallback: string) {
  const { from, ...filters } = query
  const tab = typeof from === 'string' && from ? from : fallback
  return { path: '/admin/dashboard', query: { ...filters, tab } }
}
