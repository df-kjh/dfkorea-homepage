import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, it, expect, vi } from 'vitest'
import { createDraft } from '@/composables/quote-draft'
import CompanyStep from './CompanyStep.vue'

const state = {
  draft: reactive(createDraft()),
  isVerified: () => !!state.draft.verification,
  ensureSession: vi.fn(),
}
vi.mock('@/composables/useQuoteDraft', () => ({ useQuoteDraft: () => state }))

beforeEach(() => {
  Object.assign(state.draft, createDraft(), {
    open: true,
    step: 2,
    session: {
      sessionToken: 'session',
      expiresAt: new Date(Date.now() + 1_000_000).toISOString(),
      privacy: { version: 'test', retentionDays: 365 },
    },
  })
  state.ensureSession.mockReset()
})

describe('quote contact and company validation', () => {
  it('shows errors near each field and focuses the first missing value in visual order', async () => {
    const wrapper = mount(CompanyStep, { attachTo: document.body })
    expect(wrapper.findAll('.error')).toHaveLength(0)
    expect(wrapper.vm.validate()).toBe(false)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('#quote-contactName').element)
    expect(wrapper.get('#quote-companyName').attributes('aria-describedby')).toBe(
      'quote-companyName-error',
    )
    expect(wrapper.get('#quote-companyName-error').text()).toContain('회사명')
    expect(wrapper.get('#quote-companyName-error').text()).not.toContain('100자')
    expect(wrapper.get('#quote-phone').attributes('aria-invalid')).toBe('false')
    await wrapper.get('#quote-contactName').setValue('담당자')
    expect(wrapper.vm.validate()).toBe(false)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('#quote-email').element)
    expect(wrapper.find('#quote-contactName-error').exists()).toBe(false)
    wrapper.unmount()
  })

  it('formats numeric inputs, rejects impossible dates and requires consent', async () => {
    const wrapper = mount(CompanyStep)
    for (const [key, value] of Object.entries({
      contactName: '담당자',
      email: 'customer@lighting.example',
      companyName: '예시회사',
      businessNumber: '0000000000',
      representativeName: '대표자',
      openingDate: '20230229',
    }))
      await wrapper.get('#quote-' + key).setValue(value)

    expect(state.draft.company.businessNumber).toBe('000-00-00000')
    expect(state.draft.company.openingDate).toBe('2023-02-29')
    expect(wrapper.vm.validate()).toBe(false)
    await wrapper.get('#quote-openingDate').setValue('2024-02-29')
    expect(wrapper.vm.validate()).toBe(false)
    await wrapper.get('input[type=checkbox]').setValue(true)
    expect(wrapper.vm.validate()).toBe(true)
    await wrapper.get('#quote-phone').setValue('12345')
    expect(wrapper.vm.validate()).toBe(false)
    await wrapper.get('#quote-phone').setValue('')
    expect(wrapper.vm.validate()).toBe(true)
    wrapper.unmount()
  })

  it('keeps consent unavailable until the current privacy notice has loaded', async () => {
    state.draft.session = null
    const wrapper = mount(CompanyStep)
    expect(wrapper.get('input[type=checkbox]').attributes('disabled')).toBeDefined()
    await wrapper.get('#quote-retry').trigger('click')
    expect(state.ensureSession).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
