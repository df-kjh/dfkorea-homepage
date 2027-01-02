import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { createDraft } from '@/composables/quote-draft'
import KindaQuote from './KindaQuote.vue'
import type { ExperienceConditions } from './handoff'

const api = vi.hoisted(() => ({ session: vi.fn(), submit: vi.fn() }))
vi.mock('@/api/quotes', async (original) => ({
  ...(await original<typeof import('@/api/quotes')>()),
  quotesAPI: api,
}))
const props: ExperienceConditions = {
  space: 'parking',
  settings: { mode: '그룹디밍', group: 3, standby: 20, bright: 100 },
  calc: { count: 500, watts: 40, savedWon: 14716800 },
}
const { draft } = useQuoteDraft()
beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(draft, createDraft(), {
    session: {
      sessionToken: 'testing',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      privacy: { version: 'v1', retentionDays: 365 },
    },
  })
})
describe('체험에서 온라인 견적 목록으로 이동', () => {
  it('희망 설정만 기존 목록에 추가하고 중복되지 않게 갱신한다', async () => {
    const item = {
      clientId: 'existing',
      kind: 'custom' as const,
      quantity: 1,
      name: '등기구',
      description: '별도 상담',
      options: [],
      certifications: [],
      attachmentIds: [],
    }
    draft.items.push(item)
    const wrapper = mount(KindaQuote, { props })
    expect(
      wrapper.find('.kq-notice, .kq-foot,#kinda [data-consult],input[type="tel"]').exists(),
    ).toBe(false)
    await wrapper.get('[data-zone="1"]').trigger('click')
    await wrapper.get('.kq-slider').setValue('35')
    await wrapper.get('[name="memo"]').setValue('배선 문의')
    await wrapper.get('[name=schedule]').setValue('1개월 이내')
    await wrapper.get('[data-consult]').setValue(true)
    const send = async () => {
      await wrapper.get('form').trigger('submit')
      await flushPromises()
    }
    await send()
    expect(draft).toMatchObject({ open: true, showCart: 'review', step: 1 })
    expect(draft.items[0]).toEqual(item)
    const id = draft.items[1]?.clientId
    expect(id).toBeTruthy()
    expect(draft.items[1]).toMatchObject({
      kind: 'custom',
      quantity: 500,
      power: 40,
      name: '지하주차장 LED 조명',
    })
    for (const text of [
      '그룹디밍 · 3개씩',
      '20% → 감지 100%',
      'B 구역 35%',
      '1개월 이내',
      '배선 문의',
    ])
      expect(draft.items[1]?.description).toContain(text)
    await send()
    await wrapper.setProps({ settings: { ...props.settings, mode: '개별디밍', group: 1 } })
    await wrapper.get('[data-consult]').setValue(false)
    await send()
    expect(draft.items).toHaveLength(2)
    expect(draft.items[1]?.clientId).toBe(id)
    expect(draft.items[1]?.description).toContain('개별디밍')
    expect(draft.items[1]?.description).not.toContain('킨다')
    expect(api.submit).not.toHaveBeenCalled()
    wrapper.unmount()
  })
  it('입력이 잘못되거나 이전 접수가 진행 중이면 담지 않는다', async () => {
    const wrapper = mount(KindaQuote, { props })
    for (const calc of [
      null,
      { count: 0, watts: 5, savedWon: 4 },
      { count: 1, watts: NaN, savedWon: 4 },
    ]) {
      await wrapper.setProps({ calc })
      expect(wrapper.get('[type=submit]').attributes('disabled')).toBeDefined()
      await wrapper.get('form').trigger('submit')
    }
    await wrapper.setProps(props)
    draft.busy = true
    await wrapper.get('form').trigger('submit')
    expect(draft.items).toHaveLength(0)
    expect(draft.open).toBe(false)
    expect(api.submit).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
