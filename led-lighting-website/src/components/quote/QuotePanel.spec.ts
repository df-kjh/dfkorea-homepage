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
  const media = Object.assign(new EventTarget(), { matches: mobile })
  vi.stubGlobal('matchMedia', () => media)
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
  return { wrapper, background, media }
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
  it('keeps the page interactive while the desktop badge is open and restores the draft', async () => {
    const { wrapper, background } = render()
    draft.open = true
    draft.step = 2
    await flushPromises()
    expect(actions.restore).toHaveBeenCalledOnce()
    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBeUndefined()
    expect(wrapper.find('.q-backdrop').exists()).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(background.inert).toBe(false)
    expect(wrapper.find('.basket').exists()).toBe(true)
    expect(wrapper.find('aside').exists()).toBe(false)
    background.click()
    background.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })
    document.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(false)
    expect(draft.open).toBe(true)
    await wrapper.get('.q-size-toggle').trigger('click')
    expect(wrapper.get('.q-size-toggle').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('aside').exists()).toBe(true)
    expect(wrapper.find('.bottom').exists()).toBe(false)
    await wrapper.get('.q-close').trigger('click')
    expect(draft.open).toBe(false)
    draft.open = true
    await flushPromises()
    expect(draft.step).toBe(2)
    expect(wrapper.find('aside').exists()).toBe(true)
    await wrapper.get('.q-size-toggle').trigger('click')
    expect(wrapper.find('.bottom').exists()).toBe(true)
    await wrapper.get('.q-close').trigger('keydown', { key: 'Escape' })
    expect(draft.open).toBe(false)
    wrapper.unmount()
  })
  it('keeps mobile full screen and restores the page on Escape', async () => {
    const { wrapper, background } = render(true)
    draft.open = true
    await flushPromises()
    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true')
    expect(document.body.style.overflow).toBe('hidden')
    expect(background.inert).toBe(true)
    expect(wrapper.find('.q-size-toggle').exists()).toBe(false)
    expect(wrapper.find('.bottom').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(draft.open).toBe(false)
    expect(background.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')
    wrapper.unmount()
  })
  it('unlocks the page on desktop resize and keeps the chosen panel size', async () => {
    const { wrapper, background, media } = render()
    draft.open = true
    await flushPromises()
    await wrapper.get('.q-size-toggle').trigger('click')
    media.matches = true
    media.dispatchEvent(new Event('change'))
    await nextTick()
    expect(background.inert).toBe(true)
    expect(wrapper.find('.basket').exists()).toBe(true)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    await nextTick()
    expect(document.body.style.overflow).toBe('')
    expect(background.inert).toBe(false)
    expect(wrapper.find('aside').exists()).toBe(true)
    wrapper.unmount()
  })
  it('announces product detail additions and opens the compact cart only on request', async () => {
    const { wrapper } = render()
    draft.open = true
    await flushPromises()
    draft.items.push({
      clientId: 'item-1',
      kind: 'catalog',
      quantity: 2,
      options: [],
      certifications: [],
      attachmentIds: [],
    })
    draft.showCart = true
    await flushPromises()
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(wrapper.get('.toast').text()).toContain('담았습니다')
    await wrapper.get('.basket').trigger('click')
    expect(wrapper.get('dialog .total').text()).toContain('2개')
    await wrapper.get('dialog .primary').trigger('click')
    expect(actions.next).toHaveBeenCalledOnce()
    expect(wrapper.find('dialog').exists()).toBe(false)
    wrapper.unmount()
  })
  it('allows product selection before consent and checks company fields before verification', async () => {
    const { wrapper } = render()
    draft.open = true
    await nextTick()
    await wrapper.get('.q-size-toggle').trigger('click')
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
