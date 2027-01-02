import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import QuotePhotos from './QuotePhotos.vue'

vi.mock('@/composables/useQuoteDraft', () => ({
  useQuoteDraft: () => ({ draft: { photos: [], busy: false } }),
}))

function render(mobile: boolean) {
  const media = Object.assign(new EventTarget(), { matches: mobile })
  vi.stubGlobal('matchMedia', () => media)
  let id = 0
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:photo-' + ++id)
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const wrapper = mount(QuotePhotos, { props: { itemId: 'fixture' } })
  async function select(selector: string, ...files: File[]) {
    const input = wrapper.get(selector)
    Object.defineProperty(input.element, 'files', { configurable: true, value: files })
    await input.trigger('change')
  }
  return { wrapper, media, select }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const gallery = '.upload input:not([capture])'
const camera = '.upload input[capture="environment"]'
const jpg = (name: string) => new File(['jpg'], name + '.jpg', { type: 'image/jpeg' })

describe('견적 사진 선택', () => {
  it('일반 파일 선택 버튼을 좁은 화면에서 갤러리와 후면 카메라로 나눈다', async () => {
    const { wrapper, media } = render(false)
    expect(wrapper.get('.upload').text()).toContain('사진 추가')
    expect(wrapper.find(camera).exists()).toBe(false)
    media.matches = true
    media.dispatchEvent(new Event('change'))
    await nextTick()
    expect(wrapper.get('.upload').text()).toContain('갤러리')
    expect(wrapper.get(gallery).attributes('accept')).toBe('image/*')
    expect(wrapper.get(gallery).attributes('multiple')).toBeDefined()
    expect(wrapper.get(camera).attributes('multiple')).toBeUndefined()
    wrapper.unmount()
  })
  it('갤러리와 촬영 사진에 동일한 개수 제한을 적용하고 교체 취소 시 원본을 지킨다', async () => {
    const { wrapper, select } = render(true)
    await nextTick()
    const files = [jpg('a'), jpg('b'), jpg('c')]
    await select(gallery, ...files.slice(0, 2))
    await select(camera, files[2]!)
    await select(gallery, jpg('extra'))
    expect(wrapper.get('[role=alert]').text()).toContain('3장')
    const replacement = '.replace input'
    expect(wrapper.get(replacement).attributes('accept')).toBe('image/*')
    expect(wrapper.get(replacement).attributes('capture')).toBeUndefined()
    await select(replacement)
    expect(wrapper.vm.files()).toEqual(files)
    await select(replacement, new File(['gif'], 'photo.gif', { type: 'image/gif' }))
    expect(wrapper.get('[role=alert]').text()).toContain('JPEG')
    expect(wrapper.vm.files()).toEqual(files)
    const updated = jpg('new')
    await select(replacement, updated)
    expect(wrapper.vm.files()).toEqual([updated, ...files.slice(1)])
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo-1')
    wrapper.unmount()
  })
})
