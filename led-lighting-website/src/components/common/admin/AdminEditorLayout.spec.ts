import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import AdminEditorLayout from './AdminEditorLayout.vue'
import { editorReturn } from './editor-return'

async function createEditorRouter() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/admin/products/1', '/admin/dashboard', '/admin/login'].map((path) => ({
      path,
      component: { template: '<div />' },
    })),
  })
  await router.push('/admin/dashboard')
  await router.push('/admin/products/1')
  return router
}

describe('관리자 편집 화면', () => {
  it('편집을 마치면 검색 조건, 분류, 페이지와 진입 탭을 복원한다', () => {
    const query = { from: 'products', tab: 'news', page: '3', q: '주차장등', group: 'LED' }
    expect(editorReturn(query, 'news')).toEqual({
      path: '/admin/dashboard',
      query: { tab: 'products', page: '3', q: '주차장등', group: 'LED' },
    })
    expect(editorReturn({}, 'certificates').query.tab).toBe('certificates')
  })
  it('조회·저장 중에는 저장할 수 없고 오류가 있으면 해당 필드로 이동한다', async () => {
    const wrapper = mount(AdminEditorLayout, {
      attachTo: document.body,
      global: { plugins: [await createEditorRouter()] },

      props: {
        title: '제품 수정',
        draft: {},
        sections: { general: '기본 정보' },
        editing: true,
        saving: false,
        loading: true,
      },
      slots: {
        default:
          '<section id="general" tabindex="-1"><input /><input aria-invalid="true" /></section>',
      },
    })
    try {
      const save = wrapper.get('button.is-primary')
      expect(save.attributes('disabled')).toBeDefined()
      await wrapper.setProps({ loading: false })
      await save.trigger('click')
      expect(wrapper.emitted('save')).toHaveLength(1)
      wrapper.vm.invalid('general', '제품명을 입력해주세요')
      await nextTick()
      expect(wrapper.get('[role=alert]').text()).toBe('제품명을 입력해주세요')
      expect(document.activeElement).toBe(wrapper.get('[aria-invalid=true]').element)
      await wrapper.get('[aria-invalid=true]').setValue('제품명')
      expect(wrapper.find('[role=alert]').exists()).toBe(false)
      await wrapper.setProps({ uploading: true })
      expect(save.attributes('disabled')).toBeDefined()
      expect(save.text()).toBe('업로드 중')
      await wrapper.setProps({ uploading: false, saving: true })
      expect(save.attributes('disabled')).toBeDefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('브라우저 뒤로가기에서 실제 수정만 확인하고 저장이나 로그인 이동은 방해하지 않는다', async () => {
    const router = await createEditorRouter()
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    const draft = reactive({ name: '', content: '', detail: { title: '' } })
    const wrapper = mount(AdminEditorLayout, {
      global: { plugins: [router] },
      props: {
        title: '제품 수정',
        sections: { general: '기본 정보' },
        draft,
        editing: true,
        saving: false,
        loading: true,
      },
    })
    try {
      draft.name = '칠판등'
      draft.content = '문구1\r\n문구2'
      await wrapper.setProps({ loading: false })
      draft.content = '문구1\n문구2'
      draft.detail.title = '내용'
      const completed = new Promise<void>((resolve) => {
        const stop = router.afterEach(() => {
          stop()
          resolve()
        })
      })
      router.back()
      await completed
      expect(confirm).toHaveBeenCalledTimes(1)
      expect(router.currentRoute.value.path).toBe('/admin/products/1')
      draft.detail.title = ''
      await router.push('/admin/dashboard')
      expect(router.currentRoute.value.path).toBe('/admin/dashboard')
      expect(confirm).toHaveBeenCalledTimes(1)
      draft.detail.title = '저장할 변경'
      wrapper.vm.markSaved()
      await router.push('/admin/products/1')
      expect(router.currentRoute.value.path).toBe('/admin/products/1')
      draft.detail.title = '저장 중 세션 만료'
      await router.push('/admin/login')
      expect(router.currentRoute.value.path).toBe('/admin/login')
      expect(confirm).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
      wrapper.unmount()
    }
  })
})
