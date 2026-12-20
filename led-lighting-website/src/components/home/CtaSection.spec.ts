import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import CtaSection from './CtaSection.vue'

const boundary = vi.hoisted(() => ({ open: vi.fn(), success: vi.fn(), error: vi.fn() }))
vi.mock('@/composables/useQuoteDraft', () => ({ useQuoteDraft: () => ({ open: boundary.open }) }))
vi.mock('@/composables/useToast', () => ({
  useToast: () => ({ success: boundary.success, error: boundary.error }),
}))

afterEach(() => vi.unstubAllGlobals())

it('opens the existing quote controller directly with its visible trigger', async () => {
  const cta = mount(CtaSection)
  expect(cta.find('dialog').exists()).toBe(false)
  const trigger = cta.get('[data-contact-quote]')
  await trigger.trigger('click')
  expect(boundary.open).toHaveBeenCalledWith(expect.objectContaining({ target: trigger.element }))
  cta.unmount()
})

it('copies the visible company contact details on desktop', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { userAgent: 'desktop', clipboard: { writeText } })
  const cta = mount(CtaSection)
  for (const contact of cta.findAll('.contact-options button')) await contact.trigger('click')
  await flushPromises()
  expect(writeText.mock.calls).toEqual([['032-528-2953'], ['kymkjh2002@dfkorealed.com']])
  expect(boundary.success).toHaveBeenCalledTimes(2)
  cta.unmount()
})
