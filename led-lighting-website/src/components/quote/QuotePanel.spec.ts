import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import { createDraft } from '@/composables/quote-draft'
import QuotePanel from './QuotePanel.vue'
const actions = vi.hoisted(() => ({
  restore: vi.fn(),
  next: vi.fn(),
  submit: vi.fn(),
  validate: vi.fn(),
}))
vi.mock('@/composables/useQuoteDraft', async () => {
  const { reactive } = await import('vue')
  const { createDraft } = await import('@/composables/quote-draft')
  const draft = reactive(createDraft())
  return {
    useQuoteDraft: () => ({
      draft,
      ...actions,
      close: () => {
        draft.open = false
      },
      canUndo: () => false,
      isVerified: () => false,
    }),
  }
})
const { draft } = useQuoteDraft()
function render(mobile = false) {
  vi.stubGlobal('matchMedia', () => ({
    matches: mobile,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const background = document.createElement('main')
  const host = document.createElement('div')
  host.id = 'quote-widget'
  document.body.append(background, host)
  const wrapper = mount(QuotePanel, {
    attachTo: host,
    global: {
      stubs: {
        ProductStep: true,
        CompanyStep: defineComponent({
          template: '<h1>담당자</h1>',
          methods: { validate: actions.validate },
        }),
        ReviewStep: true,
        SuccessState: true,
        QuoteItemList: true,
      },
    },
  })
  return { wrapper, background }
}
beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(draft, createDraft())
})
afterEach(() => {
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  vi.unstubAllGlobals()
})
describe('product-first quote panel', () => {
  it.each([false, true])(
    'confines focus to the quote dialog and releases it on escape, mobile %s',
    async (mobile) => {
      const { wrapper, background } = render(mobile)
      draft.open = true
      await flushPromises()
      expect(actions.restore).toHaveBeenCalledOnce()
      expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true')
      expect(document.body.style.overflow).toBe('hidden')
      expect(background.inert).toBe(true)
      expect(wrapper.find('.bottom').exists()).toBe(mobile)
      expect(wrapper.find('aside').exists()).toBe(!mobile)
      expect(wrapper.find('.q-backdrop').exists()).toBe(!mobile)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      await nextTick()
      expect(draft.open).toBe(false)
      expect(background.inert).toBe(false)
      expect(document.body.style.overflow).toBe('')
      wrapper.unmount()
    },
  )
  it('returns to the page from the desktop backdrop without resetting the draft', async () => {
    const { wrapper, background } = render()
    draft.open = true
    draft.step = 2
    await flushPromises()
    await wrapper.get('.q-backdrop').trigger('click')
    expect(draft.open).toBe(false)
    expect(draft.step).toBe(2)
    expect(background.inert).toBe(false)
    wrapper.unmount()
  })
  it('allows product selection before consent and checks company fields before verification', async () => {
    const { wrapper } = render()
    draft.open = true
    await nextTick()
    expect(wrapper.get('aside .primary').attributes('disabled')).toBeDefined()
    draft.items.push({
      clientId: 'item-1',
      kind: 'custom',
      name: '테스트 조명',
      description: '요구 사항',
      quantity: 24,
      options: [],
      certifications: [],
      attachmentIds: [],
    })
    await nextTick()
    expect(wrapper.get('.total strong').text()).toBe('24')
    await wrapper.get('aside .primary').trigger('click')
    expect(actions.next).toHaveBeenCalledOnce()
    draft.step = 2
    await nextTick()
    actions.validate.mockReturnValue(false)
    await wrapper.get('aside .primary').trigger('click')
    expect(actions.next).toHaveBeenCalledOnce()
    actions.validate.mockReturnValue(true)
    await wrapper.get('aside .primary').trigger('click')
    expect(actions.next).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
  it('allows only the same pending request to be checked even after verification expires', async () => {
    const { wrapper } = render(true)
    draft.open = true
    draft.step = 3
    draft.pendingSubmission = {} as NonNullable<typeof draft.pendingSubmission>
    draft.items.push({
      clientId: 'x',
      kind: 'custom',
      quantity: 1,
      options: [],
      certifications: [],
      attachmentIds: [],
    })
    await nextTick()
    expect(wrapper.get('.bottom .primary').text()).toContain('접수 결과 다시 확인')
    await wrapper.get('.bottom .primary').trigger('click')
    expect(actions.submit).toHaveBeenCalledOnce()
    expect(wrapper.get('nav button').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })
})
