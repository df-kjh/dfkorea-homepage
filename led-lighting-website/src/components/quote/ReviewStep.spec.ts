import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { createDraft } from '@/composables/quote-draft'
import ReviewStep from './ReviewStep.vue'
import SuccessState from './SuccessState.vue'

const state = { draft: reactive(createDraft()), reset: vi.fn() }
vi.mock('@/composables/useQuoteDraft', () => ({ useQuoteDraft: () => state }))
const options = { global: { stubs: { QuoteItemList: true } } }

beforeEach(() => {
  Object.assign(state.draft, createDraft(), { step: 3, open: true })
  state.draft.company.email = 'customer@lighting.example'
})

afterEach(() => vi.unstubAllGlobals())

describe('quote review and receipt', () => {
  it('routes product edits to step 1 and contact edits to step 2', async () => {
    const wrapper = mount(ReviewStep, options)
    const edits = wrapper.findAll('.row .link')
    await edits[0]!.trigger('click')
    await edits[1]!.trigger('click')
    expect(wrapper.emitted('go')).toEqual([[1], [2]])
    expect(wrapper.text()).toContain(state.draft.company.email)
    wrapper.unmount()
  })
  it('keeps the request read-only while waiting for a definitive receipt', () => {
    state.draft.pendingSubmission = {
      idempotencyKey: 'sample',
      verificationToken: 'verified',
      company: state.draft.company,
      items: [],
      consentVersion: 'test',
    }
    const wrapper = mount(ReviewStep, options)
    expect(wrapper.text()).not.toContain('제품 수정')
    expect(wrapper.text()).not.toContain('정보 수정')
    expect(wrapper.text()).toContain('접수 결과')
    expect(wrapper.get('textarea').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input[type=date]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })
  it('copies only the real receipt number and shows the actual total quantity', async () => {
    state.draft.reference = 'TEST-REFERENCE'
    state.draft.items = [
      {
        clientId: 'one',
        kind: 'catalog',
        quantity: 12,
        certifications: [],
        options: [],
        attachmentIds: [],
      },
    ]
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = mount(SuccessState, options)
    expect(wrapper.text()).toContain('총 12개')
    await wrapper.get('.ref button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('TEST-REFERENCE')
    expect(wrapper.text()).toContain('복사 완료')
    await wrapper.get('.primary').trigger('click')
    expect(state.reset).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
  it('keeps the reference available to copy by hand if clipboard access is unavailable', async () => {
    state.draft.reference = 'TEST-REFERENCE'
    vi.stubGlobal('navigator', {})
    const wrapper = mount(SuccessState, options)
    await wrapper.get('.ref button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('직접 복사')
    expect(wrapper.text()).toContain('TEST-REFERENCE')
    wrapper.unmount()
  })
})
