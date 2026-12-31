import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { Product } from '@/types'
import type { Story } from './catalog'
import { addItem, catalogItem, catalogSelection, restoredCatalog } from '@/composables/quote-draft'
import CatalogQuote from './CatalogQuote.vue'
import CatalogSpecification from '@/components/quote/CatalogSpecification.vue'

const addProduct = vi.hoisted(() => vi.fn())
vi.mock('@/api/quotes', () => ({
  quotesAPI: { session: vi.fn() },
  quoteError: (error: Error) => error.message,
}))
vi.mock('@/composables/useQuoteDraft', () => ({
  useQuoteDraft: () => ({ addProduct, uid: () => 'new-id' }),
}))
const model: Product = {
  id: 'one',
  name: '몰드바 조명',
  modelName: 'DF-MOL-40',
  dimensions: '1200*58*60',
  power: [30, 40],
  colorTemp: [5700],
  options: ['개별디밍', '센서', '그룹디밍'],
  certifications: ['KS'],
  category: '조명',
  images: [],
  lifespan: 40000,
  ledChipManufacturer: '서울반도체',
  description: '',
  createdAt: '',
  updatedAt: '',
}
const modes = ['상시', '개별디밍', '그룹디밍']
function view(key: string, product: Product, fields: Record<string, string[]>) {
  const story = { key, name: product.name, front: '/front.webp', fields } as Story
  const wrapper = mount(CatalogQuote, { props: { product, story } })
  const button = (label: string) => wrapper.findAll('button').find((el) => el.text() === label)!
  return { wrapper, button }
}

describe('CatalogQuote', () => {
  beforeEach(() => addProduct.mockClear())
  it('opens the actual draft and merges matching sensor configurations for one SKU only', async () => {
    const { useQuoteDraft } = await vi.importActual<typeof import('@/composables/useQuoteDraft')>(
      '@/composables/useQuoteDraft',
    )
    const quote = useQuoteDraft()
    quote.draft.session = {
      sessionToken: 'local',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      privacy: { version: 'v1', retentionDays: 30 },
    }
    const { wrapper, button } = view('mold', model, { '점등 방식': modes })
    await button('그룹디밍').trigger('click')
    await wrapper.get('input').setValue('0')
    await wrapper.get('[data-quote]').trigger('click')
    expect(addProduct).not.toHaveBeenCalled()
    await wrapper.get('input').setValue('2')
    addProduct.mockImplementationOnce(quote.addProduct)
    await wrapper.get('[data-quote]').trigger('click')
    expect(quote.draft).toMatchObject({ open: true, step: 1, showCart: true, error: '' })
    await button('PIR').trigger('click')
    addProduct.mockImplementationOnce(quote.addProduct).mockImplementationOnce(quote.addProduct)
    await wrapper.get('[data-quote]').trigger('click')
    await wrapper.get('[data-quote]').trigger('click')
    expect(quote.draft.items).toMatchObject([
      { productId: model.id, quantity: 2, description: '센서 M/W' },
      { productId: model.id, quantity: 4, description: '센서 PIR' },
    ])
  })
  it('sends registered options, quantity and selected sensor to the main draft', async () => {
    const { wrapper, button } = view('mold', model, { '점등 방식': modes })
    expect(wrapper.text()).not.toContain('PIR')
    await wrapper.setProps({ mode: '그룹디밍' })
    await button('PIR').trigger('click')
    await wrapper.get('input').setValue('8')
    expect(wrapper.get('output').text()).toBe('총 9.6 m')
    await wrapper.get('[data-quote]').trigger('click')
    expect(addProduct).toHaveBeenCalledWith(model, expect.any(MouseEvent), {
      quantity: 8,
      power: 40,
      colorTemp: 5700,
      description: '센서 PIR',
      options: ['센서', '그룹디밍'],
    })
    await button('상시').trigger('click')
    await wrapper.get('[data-quote]').trigger('click')
    expect(addProduct.mock.lastCall?.[2]).toMatchObject({ options: [], description: undefined })
  })
  it('uses the actual emergency option and does not force dimming on a different wattage', async () => {
    const product = {
      ...model,
      modelName: 'DF-WR-40',
      power: [25, 40, 50],
      options: [...model.options!, '밧데리 비상'],
    }
    const { wrapper, button } = view('wall', product, {
      '점등 방식': modes,
      '비상 전원': ['없음', '배터리', '발전기'],
    })
    expect(wrapper.text()).not.toContain('발전기')
    expect(button('그룹디밍').attributes('aria-pressed')).toBe('true')
    await button('배터리').trigger('click')
    await button('25W').trigger('click')
    await wrapper.setProps({ mode: '개별디밍' })
    expect(button('개별디밍').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-quote]').trigger('click')
    expect(addProduct.mock.lastCall?.[2]).toMatchObject({
      power: 25,
      options: ['밧데리 비상'],
      description: undefined,
    })
  })
  it('limits 80W edge to 5700K, and asks by email without submitting a quote', async () => {
    const product = {
      ...model,
      modelName: 'DF-FPE-40R',
      power: [40, 80],
      colorTemp: [4000, 3000, 5700],
    }
    const { wrapper, button } = view('edge', product, {
      '점등 방식': modes,
      색온도: ['4000K', '5700K'],
    })
    expect(wrapper.text()).not.toContain('3000K')
    await button('4000K').trigger('click')
    await button('80W').trigger('click')
    await button('제품 문의').trigger('click')
    expect(decodeURIComponent(wrapper.get('a[href^=mailto]').attributes('href')!)).toContain(
      '색온도 5700K',
    )
    expect(addProduct).not.toHaveBeenCalled()
  })
  it('keeps different lengths separate through edit and restore without persisting free text', async () => {
    const product = { ...model, modelName: 'PIPE', power: [1], dimensions: '1200,900,600,300' }
    const { wrapper, button } = view('p01', product, { 길이: ['300 mm', '900 mm', '1,200 mm'] })
    expect(wrapper.text()).not.toContain('5700K')
    await button('900 mm').trigger('click')
    await wrapper.get('[data-quote]').trigger('click')
    const first = { ...catalogItem(product, 'a'), ...addProduct.mock.lastCall?.[2] }
    expect(first).toMatchObject({
      power: undefined,
      colorTemp: undefined,
      description: '길이 900 mm',
    })
    const list = addItem([first], { ...first, clientId: 'b', description: '길이 300 mm' })
    const rows = catalogSelection(list)
    expect(
      restoredCatalog([...rows, { ...rows[0], detail: '125 mm' }], [product]).map(
        (i) => i.description,
      ),
    ).toEqual(['길이 900 mm', '길이 300 mm'])
    expect(
      JSON.stringify(catalogSelection([{ ...first, description: '사적인 요청' }])),
    ).not.toContain('사적인 요청')
    const edit = mount(CatalogSpecification, { props: { product, item: first } })
    expect(edit.vm.selection().description).toBe('길이 900 mm')
    await edit.get('select').setValue('1,200 mm')
    expect(edit.vm.selection().description).toBe('길이 1,200 mm')
  })
})
