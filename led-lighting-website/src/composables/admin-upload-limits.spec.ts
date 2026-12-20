import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import apiClient from '@/api/client'
import { uploadAPI } from '@/api'
import { useImageUpload } from './useImageUpload'
import ImageUploader from '@/components/common/ImageUploader.vue'
import PDFUploader from '@/components/common/PDFUploader.vue'

const { error } = vi.hoisted(() => ({ error: vi.fn() }))
vi.mock('element-plus', () => ({ ElMessage: { error, success: vi.fn() } }))
vi.mock('@/composables/useToast', () => ({ useToast: () => ({ error }) }))
const file = (size: number, pdf = false) =>
  new File([new Uint8Array(size)], pdf ? 'certificate.pdf' : 'photo.png', {
    type: pdf ? 'application/pdf' : 'image/png',
  })
const originalAdapter = apiClient.defaults.adapter
afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})
let sent: number
beforeEach(() => {
  sent = 0
  error.mockClear()
  apiClient.defaults.adapter = async (config) => {
    sent += 1
    return {
      data: { url: 'https://assets.example.test/temp/image-1-2.webp' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }
  }
})

describe('hosted admin upload size contract', () => {
  it.each(['uploadImage', 'uploadFile'] as const)(
    'rejects %s above 4MiB before creating an HTTP request',
    async (method) => {
      await expect(
        uploadAPI[method](file(4 * 1024 * 1024 + 1, method === 'uploadFile')),
      ).rejects.toThrow('4MB')
      expect(sent).toBe(0)
    },
  )
  it.each(['uploadImage', 'uploadFile'] as const)(
    'accepts the 4MiB boundary for %s',
    async (method) => {
      await expect(
        uploadAPI[method](file(4 * 1024 * 1024, method === 'uploadFile')),
      ).resolves.toMatchObject({ status: 200 })
      expect(sent).toBe(1)
    },
  )
  it('rejects oversized images in markdown batches before uploading any files', async () => {
    const uploader = useImageUpload()
    await expect(
      uploader.uploadMultipleImages([file(10), file(4 * 1024 * 1024 + 1)]),
    ).rejects.toThrow()
    expect(sent).toBe(0)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('4MB'))
  })
  it('rejects an oversized PDF through the shared hook', async () => {
    await expect(
      useImageUpload().uploadPdfFile(file(4 * 1024 * 1024 + 1, true)),
    ).resolves.toBeNull()
    expect(sent).toBe(0)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('4MB'))
  })
  it.each([
    ['image', ImageUploader, false],
    ['PDF', PDFUploader, true],
  ] as const)(
    'advertises and enforces the same 4MB %s selection limit',
    async (_name, component, pdf) => {
      const upload = vi.fn().mockResolvedValue('https://assets.example.test/file')
      const wrapper = mount(component, {
        global: { provide: { imageUpload: { upload, uploadPdf: upload } } },
      })
      expect(wrapper.text()).toContain('최대 4MB')
      const input = wrapper.find('input[type=file]')
      Object.defineProperty(input.element, 'files', {
        configurable: true,
        value: [file(4 * 1024 * 1024 + 1, pdf)],
      })
      await input.trigger('change')
      await flushPromises()
      expect(upload).not.toHaveBeenCalled()
      expect(error).toHaveBeenCalledWith(expect.stringContaining('4MB'))
      wrapper.unmount()
    },
  )
})

describe('관리자 동시 업로드', () => {
  const deferred = () => {
    let finish!: () => void
    const promise = new Promise<void>((resolve) => {
      finish = resolve
    })
    return { promise, finish }
  }
  it('사진과 PDF 중 먼저 끝난 요청만으로 저장을 허용하지 않는다', async () => {
    const image = deferred()
    const pdf = deferred()
    apiClient.defaults.adapter = async (config) => {
      const isPdf = config.url === '/upload/file'
      await (isPdf ? pdf : image).promise
      return {
        data: { url: isPdf ? 'mark.pdf' : 'mark.png' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    const upload = useImageUpload()
    const first = upload.upload(file(10))
    const second = upload.uploadPdf(file(10, true))
    expect(upload.uploading.value).toBe(true)
    pdf.finish()
    expect(await second).toBe('mark.pdf')
    expect(upload.uploading.value).toBe(true)
    image.finish()
    expect(await first).toBe('mark.png')
    expect(upload.uploading.value).toBe(false)
    expect(upload.tempImages.value).toEqual(['mark.pdf', 'mark.png'])
  })
  it('일괄 업로드가 중간에 실패해도 다른 파일의 전송 완료를 기다린다', async () => {
    const waiting = deferred()
    apiClient.defaults.adapter = async (config) => {
      if (++sent === 1) throw new Error('failed')
      await waiting.promise
      return { data: { url: 'ok.png' }, status: 200, statusText: 'OK', headers: {}, config }
    }
    const upload = useImageUpload()
    await expect(upload.uploadMultipleImages([file(10), file(20)])).rejects.toThrow('failed')
    expect(upload.uploading.value).toBe(true)
    waiting.finish()
    await flushPromises()
    expect(upload.uploading.value).toBe(false)
    expect(upload.tempImages.value).toEqual(['ok.png'])
  })
  it.each([
    ['이미지', ImageUploader, false],
    ['PDF', PDFUploader, true],
  ] as const)('%s 업로드 중 같은 칸의 교체 및 삭제를 차단한다', async (name, component, pdf) => {
    const waiting = deferred()
    const upload = vi.fn(async () => {
      await waiting.promise
      return 'new'
    })
    const wrapper = mount(component, {
      props: { modelValue: 'old' },
      global: { provide: { imageUpload: { upload, uploadPdf: upload } } },
    })
    const drop = () =>
      wrapper.get('label').trigger('drop', { dataTransfer: { files: [file(10, pdf)] } })
    await drop()
    expect(wrapper.get('input').element.disabled).toBe(true)
    expect(wrapper.get('button').element.disabled).toBe(true)
    expect(wrapper.get('[role=status]').text()).toContain(name + ' 업로드 중')
    await drop()
    await wrapper.get('button').trigger('click')
    expect(upload).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    waiting.finish()
    await flushPromises()
    expect(wrapper.get('input').element.disabled).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toEqual([['new']])
    wrapper.unmount()
  })
})
