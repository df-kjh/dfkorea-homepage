import { flushPromises, mount } from '@vue/test-utils'
import type { QuoteItem, QuotePhoto } from '@/types/quote'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import ProductPicker from './ProductPicker.vue'
import ProductStep from './ProductStep.vue'
const api = vi.hoisted(() => ({ getPaginated: vi.fn(), getFilterOptions: vi.fn() }))
vi.mock('@/api', () => ({ productsAPI: api }))
const draft = {
  items: [] as QuoteItem[],
  photos: [] as QuotePhoto[],
  busy: false,
  pendingSubmission: null,
}
const saveItem = vi.fn()
const fetchOne = vi.hoisted(() => vi.fn())
vi.mock('@/api/public-client', () => ({ default: { get: fetchOne } }))
vi.mock('@/composables/useQuoteDraft', () => ({
  useQuoteDraft: () => ({ saveItem, uid: () => 'id', draft }),
}))
beforeEach(() => {
  draft.items = []
  draft.photos = []
  saveItem.mockReset().mockResolvedValue(true)
  api.getFilterOptions.mockResolvedValue({
    data: {
      categories: ['벽부등', '몰드바', '원형센서'],
      power: [40, 50],
      colorTemp: [5700],
      options: ['센서'],
      certifications: ['KS'],
    },
  })
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})
describe('product picker search', () => {
  it('shows catalog fetch failure separately from zero matching products', async () => {
    api.getPaginated.mockRejectedValueOnce(new Error('offline'))
    api.getFilterOptions.mockResolvedValue({
      data: { categories: [], power: [], colorTemp: [], options: [], certifications: [] },
    })
    const wrapper = mount(ProductPicker)
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('불러오지 못했습니다')
    expect(wrapper.text()).not.toContain('일치하는 제품이 없습니다')
    wrapper.unmount()
  })
  it('discards stale catalog responses after a new search condition', async () => {
    vi.useFakeTimers()
    let oldResponse!: (value: unknown) => void
    api.getPaginated
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            oldResponse = resolve
          }),
      )
      .mockResolvedValueOnce({ data: { data: [], total: 0, page: 1, limit: 8, totalPages: 0 } })
    const wrapper = mount(ProductPicker)
    await wrapper.find('input[type="search"]').setValue('new-model')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    oldResponse({
      data: {
        data: [{ id: 'stale', name: '오래된 제품', images: [], power: [], certifications: [] }],
        total: 1,
        page: 1,
      },
    })
    await flushPromises()
    expect(wrapper.text()).not.toContain('오래된 제품')
    expect(wrapper.text()).toContain('일치하는 제품이 없습니다')
    wrapper.unmount()
  })
})

const product = (id: string) => ({
  id,
  name: `제품 ${id}`,
  images: [],
  power: [40],
  colorTemp: [5700],
  certifications: [],
})
const page = (id: string, number = 1) => ({ data: { data: [product(id)], total: 3, page: number } })
const button = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('button').find((node) => node.text() === text)!

describe('catalog append and selection continuity', () => {
  it.each(['success', 'failure'] as const)(
    'retains existing result nodes and scroll throughout append %s and retry',
    async (outcome) => {
      let resolve!: (value: unknown) => void
      let reject!: (reason: Error) => void
      api.getPaginated
        .mockReset()
        .mockResolvedValueOnce(page('first'))
        .mockImplementationOnce(
          () =>
            new Promise((yes, no) => {
              resolve = yes
              reject = no
            }),
        )
      const host = document.createElement('div')
      host.className = 'q-body'
      document.body.append(host)
      const wrapper = mount(ProductPicker, { attachTo: host })
      await flushPromises()
      const first = wrapper.get('.product').element
      host.scrollTop = 413
      await button(wrapper, '제품 더 보기').trigger('click')
      expect(wrapper.get('.product').element).toBe(first)
      expect(host.scrollTop).toBe(413)
      expect(wrapper.find('.more button').attributes('disabled')).toBeDefined()
      // Keep the user's current position, including movement while the network is pending.
      host.scrollTop = 389
      if (outcome === 'success') resolve(page('second', 2))
      else reject(new Error('offline'))
      await flushPromises()
      expect(wrapper.get('.product').element).toBe(first)
      expect(host.scrollTop).toBe(389)
      if (outcome === 'failure') {
        api.getPaginated.mockResolvedValueOnce(page('second', 2))
        await button(wrapper, '다시 시도').trigger('click')
        await flushPromises()
        expect(wrapper.get('.product').element).toBe(first)
        expect(host.scrollTop).toBe(389)
      }
      expect(wrapper.findAll('.product')).toHaveLength(2)
      wrapper.unmount()
      host.remove()
    },
  )
  it('ignores an append response after filters change', async () => {
    vi.useFakeTimers()
    let oldResponse!: (value: unknown) => void
    api.getPaginated
      .mockReset()
      .mockResolvedValueOnce(page('first'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            oldResponse = resolve
          }),
      )
      .mockResolvedValueOnce(page('filtered'))
    const wrapper = mount(ProductPicker)
    await flushPromises()
    await button(wrapper, '제품 더 보기').trigger('click')
    await wrapper.get('input[type="search"]').setValue('filtered')
    await vi.advanceTimersByTimeAsync(300)
    oldResponse(page('stale', 2))
    await flushPromises()
    expect(wrapper.findAll('.product')).toHaveLength(1)
    expect(wrapper.get('.product').text()).toContain('제품 filtered')
    wrapper.unmount()
  })
  it('orders the featured categories without discarding other SKUs or cart badges', async () => {
    draft.items = [
      {
        kind: 'catalog',
        productId: '벽부등',
        clientId: 'id',
        quantity: 12,
        options: [],
        certifications: [],
        attachmentIds: [],
      },
    ]
    const data = ['방습등', '원형센서', '벽부등', '몰드바'].map((category) => ({
      ...product(category),
      category,
    }))
    api.getPaginated.mockReset().mockResolvedValue({ data: { data, total: data.length, page: 1 } })
    const wrapper = mount(ProductPicker)
    await flushPromises()
    expect(wrapper.findAll('.product strong').map((el) => el.text())).toEqual([
      '제품 몰드바',
      '제품 벽부등',
      '제품 원형센서',
      '제품 방습등',
    ])
    expect(wrapper.findAll('.product')[1]!.find('.tag').exists()).toBe(true)
    wrapper.unmount()
  })
  it('parses only standalone wattage terms, keeping the model number intact', async () => {
    vi.useFakeTimers()
    api.getPaginated.mockReset().mockResolvedValue(page('first'))
    const wrapper = mount(ProductPicker)
    await wrapper.get('input[type="search"]').setValue('DF-MOL-40 40w')
    await vi.advanceTimersByTimeAsync(300)
    expect(api.getPaginated).toHaveBeenLastCalledWith(
      1,
      36,
      'DF-MOL-40',
      '',
      expect.objectContaining({ power: [40] }),
    )
    await wrapper.get('input[type="search"]').setValue('DF-MOL-40')
    await vi.advanceTimersByTimeAsync(300)
    expect(api.getPaginated).toHaveBeenLastCalledWith(
      1,
      36,
      'DF-MOL-40',
      '',
      expect.objectContaining({ power: [] }),
    )
    wrapper.unmount()
  })
  it('applies detailed filter changes only upon confirmation', async () => {
    vi.useFakeTimers()
    api.getPaginated.mockReset().mockResolvedValue(page('first'))
    const wrapper = mount(ProductPicker, { attachTo: document.body })
    await flushPromises()
    await wrapper.get('.filter').trigger('click')
    await wrapper.get('dialog select').setValue('40')
    await wrapper.get('dialog').trigger('cancel')
    await vi.advanceTimersByTimeAsync(300)
    expect(api.getPaginated).toHaveBeenCalledTimes(1)
    await wrapper.get('.filter').trigger('click')
    await wrapper.get('dialog select').setValue('50')
    await wrapper.get('dialog .primary').trigger('click')
    await vi.advanceTimersByTimeAsync(300)
    expect(api.getPaginated).toHaveBeenLastCalledWith(
      1,
      36,
      '',
      '',
      expect.objectContaining({ power: [50] }),
    )
    wrapper.unmount()
  })
})

describe('quote product dialog', () => {
  beforeEach(() => {
    api.getPaginated.mockReset().mockResolvedValue(page('first'))
  })
  it('opens the selected SKU in a modal and returns to the same result on cancel', async () => {
    const wrapper = mount(ProductStep, { attachTo: document.body })
    await flushPromises()
    const origin = wrapper.get('.product')
    ;(origin.element as HTMLElement).focus()
    await origin.trigger('click')
    expect(wrapper.vm.isEditing()).toBe(true)
    expect(wrapper.get('dialog').element.open).toBe(true)
    expect(wrapper.get('.preview h2').text()).toBe('제품 first')
    await wrapper.get('dialog button[aria-label="창 닫기"]').trigger('click')
    expect(wrapper.vm.isEditing()).toBe(false)
    expect(wrapper.get('.product').element).toBe(origin.element)
    expect(saveItem).not.toHaveBeenCalled()
    wrapper.unmount()
  })
  it('submits registered defaults without manually changing the specification', async () => {
    const wrapper = mount(ProductStep, { attachTo: document.body })
    await flushPromises()
    await wrapper.get('.product').trigger('click')
    expect(wrapper.findAll('select').map((s) => s.element.value)).toEqual(['40', '5700'])
    await wrapper.get('.qty input').setValue('24')
    await wrapper.get('.modalend .primary').trigger('click')
    await flushPromises()
    expect(saveItem).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'first',
        quantity: 24,
        power: 40,
        colorTemp: 5700,
      }),
      [],
    )
    expect(wrapper.vm.isEditing()).toBe(false)
    expect(wrapper.emitted('saved')?.[0]?.[0]).toContain('24개')
    wrapper.unmount()
  })
  it('prefills matching search values over the model wattage and preserves manual consultation', async () => {
    vi.useFakeTimers()
    const lamp = { ...product('wall'), modelName: 'DF-WR-40', power: [25, 40, 50] }
    api.getPaginated.mockResolvedValue({ data: { data: [lamp], total: 1, page: 1 } })
    const wrapper = mount(ProductStep, { attachTo: document.body })
    await flushPromises()
    await wrapper.get('input[type=search]').setValue('50W')
    await vi.advanceTimersByTimeAsync(300)
    await wrapper.get('.product').trigger('click')
    expect(wrapper.get('select').element.value).toBe('50')
    await wrapper.get('select').setValue('')
    await wrapper.get('.modalend .primary').trigger('click')
    await flushPromises()
    const saved = saveItem.mock.calls[0]![0]
    expect(saved.power).toBeUndefined()
    draft.items = [saved]
    fetchOne.mockResolvedValue({ data: lamp })
    wrapper.vm.edit(0)
    await flushPromises()
    expect(wrapper.get('select').element.value).toBe('')
    wrapper.unmount()
  })
  it('retains the original item on cancellation and the same client ID when editing', async () => {
    draft.items = [
      {
        kind: 'catalog',
        name: '제품 old',
        productId: 'old',
        clientId: 'original',
        quantity: 10,
        options: ['센서'],
        certifications: [],
        attachmentIds: [],
      },
    ]
    fetchOne.mockResolvedValue({ data: { ...product('old'), options: ['센서'] } })
    const wrapper = mount(ProductStep, { attachTo: document.body })
    wrapper.vm.edit(0)
    await flushPromises()
    expect(fetchOne).toHaveBeenCalledWith('/products/old', expect.anything())
    await wrapper.get('.choices input').setValue(false)
    await wrapper.get('dialog').trigger('cancel')
    expect(draft.items[0]!.options).toEqual(['센서'])
    wrapper.vm.edit(0)
    await flushPromises()
    await wrapper.get('.modalend .primary').trigger('click')
    await flushPromises()
    expect(saveItem).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'original',
        productId: 'old',
        quantity: 10,
        options: ['센서'],
      }),
      [],
    )
    wrapper.unmount()
  })
  it('shows all optional specifications on opening a direct request and saves them', async () => {
    const wrapper = mount(ProductStep, { attachTo: document.body })
    await wrapper.get('.quick').trigger('click')
    const dialog = wrapper.get('dialog')
    expect(dialog.find('details').exists()).toBe(false)
    const fields = dialog.get('fieldset')
    expect(fields.get('legend').text()).toContain('선택')
    const inputs = fields.findAll('input')
    expect(inputs).toHaveLength(4)
    expect(inputs.every(({ element }) => !element.required)).toBe(true)
    await dialog.get('input[required]').setValue('주차장등')
    await dialog.get('textarea').setValue('센서 연동')
    await inputs[0]!.setValue('40')
    await inputs[1]!.setValue('5700')
    await inputs[2]!.setValue('1200mm')
    await inputs[3]!.setValue('KS, 고효율')
    await dialog.get('.modalend .primary').trigger('click')
    await flushPromises()
    expect(saveItem).toHaveBeenCalledWith(
      expect.objectContaining({
        power: 40,
        colorTemp: 5700,
        dimensions: '1200mm',
        certifications: ['KS', '고효율'],
      }),
      [],
    )
    wrapper.unmount()
  })
  it('keeps new photo previews local until the item is saved and releases them when cancelled', async () => {
    const preview = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:local')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const wrapper = mount(ProductStep, { attachTo: document.body })
    await wrapper.get('.quick').trigger('click')
    const input = wrapper.get('.upload input')
    const photo = new File(['example'], 'example.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [photo] })
    await input.trigger('change')
    expect(wrapper.get('.photos img').attributes('src')).toBe('blob:local')
    expect(draft.photos).toEqual([])
    await wrapper.get('dialog').trigger('cancel')
    expect(revoke).toHaveBeenCalledWith('blob:local')
    expect(saveItem).not.toHaveBeenCalled()
    wrapper.unmount()
    preview.mockRestore()
    revoke.mockRestore()
  })
  it('does not mutate original photos when discarding changes to a custom product', async () => {
    draft.items = [
      {
        kind: 'custom',
        name: '현장 조명',
        clientId: 'original',
        quantity: 10,
        options: [],
        certifications: [],
        attachmentIds: [],
        description: '개별디밍',
      },
    ]
    draft.photos = [
      {
        itemId: 'original',
        clientId: 'photo',
        file: new File(['test'], 'test.png', { type: 'image/png' }),
        preview: 'blob:existing',
      },
    ]
    const wrapper = mount(ProductStep, { attachTo: document.body })
    wrapper.vm.edit(0)
    await flushPromises()
    await wrapper.get('.photos button').trigger('click')
    expect(wrapper.find('.photos img').exists()).toBe(false)
    await wrapper.get('dialog').trigger('cancel')
    expect(draft.photos).toHaveLength(1)
    wrapper.vm.edit(0)
    await flushPromises()
    await wrapper.get('textarea').setValue('그룹디밍')
    await wrapper.get('.modalend .primary').trigger('click')
    await flushPromises()
    expect(saveItem).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'original', description: '그룹디밍' }),
      draft.photos,
    )
    wrapper.unmount()
  })
})
