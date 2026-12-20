import { afterEach, it, expect, vi } from 'vitest'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AdminLogin from './AdminLogin.vue'
import AdminDashboard from './AdminDashboard.vue'

const api = vi.hoisted(() => ({
  authAPI: { login: vi.fn(), session: vi.fn(), logout: vi.fn() },
  productsAPI: { getPaginated: vi.fn(), delete: vi.fn() },
  certificatesAPI: { getAll: vi.fn(), delete: vi.fn() },
  postsAPI: { getPaginated: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/api', () => api)
vi.mock('@/components/admin/TenderManagement.vue', () => ({
  default: { template: '<h1>입찰 공고</h1>' },
}))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})
async function open(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }],
  })
  await router.push(path)
  const wrapper = mount(path === '/admin/login' ? AdminLogin : AdminDashboard, {
    global: { plugins: [router] },
  })
  await flushPromises()
  return { wrapper, router }
}
it('이미 로그인한 경우 대시보드로 이동한다', async () => {
  api.authAPI.session.mockResolvedValue({ data: { user: { username: 'admin' } } })
  const { router } = await open('/admin/login')
  expect(router.currentRoute.value.path).toBe('/admin/dashboard')
})
it('익명 로그인 시 빈 입력을 검사하고 인증 거절을 표시한다', async () => {
  api.authAPI.session.mockRejectedValue({ response: { status: 401 } })
  api.authAPI.login.mockRejectedValue({ response: { status: 401 } })
  const { wrapper } = await open('/admin/login')
  await wrapper.get('form').trigger('submit')
  expect(wrapper.get('[role="alert"]').text()).toContain('아이디')
  expect(api.authAPI.login).not.toHaveBeenCalled()
  await wrapper.get('#username').setValue(' admin ')
  await wrapper.get('#password').setValue('example')
  await wrapper.get('[aria-label="비밀번호 보기"]').trigger('click')
  expect(wrapper.get('#password').attributes('type')).toBe('text')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(api.authAPI.login).toHaveBeenCalledWith({ username: 'admin', password: 'example' })
  expect(wrapper.get('[role="alert"]').text()).toContain('확인')
})
const product = { id: 'p1', name: '주차장등', modelName: 'DF-1', category: '조명' }
const page = { data: { data: [product], total: 21, totalPages: 2 } }
it('편집 시 페이지와 검색어를 전달하고 메뉴 복귀 시 검색을 복원한다', async () => {
  api.productsAPI.getPaginated.mockResolvedValue(page)
  api.postsAPI.getPaginated.mockResolvedValue({ data: { data: [], total: 0, totalPages: 0 } })
  const { wrapper, router } = await open('/admin/dashboard?tab=products&page=2&q=DF')
  expect(api.productsAPI.getPaginated).toHaveBeenCalledWith(2, 20, 'DF')
  const edit = router.resolve(wrapper.get('[aria-label="주차장등 수정"]').attributes('href')!)
  expect(edit.path).toBe('/admin/products/p1')
  expect(edit.query).toEqual({ tab: 'products', from: 'products', q: 'DF', page: '2' })
  await router.push('/admin/dashboard?tab=news')
  await flushPromises()
  expect(wrapper.get('h1').text()).toBe('소식 관리')
  router.back()
  await flushPromises()
  expect(wrapper.get('input').element.value).toBe('DF')
  expect(wrapper.get('nav a[aria-current]').text()).toBe('제품')
  await wrapper.get('[aria-label="검색 초기화"]').trigger('click')
  await flushPromises()
  expect(api.productsAPI.getPaginated).toHaveBeenLastCalledWith(1, 20, '')
})
it('조회 실패 재시도 및 마지막 항목 삭제 후 이전 페이지 이동을 처리한다', async () => {
  api.productsAPI.getPaginated
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(page)
    .mockResolvedValueOnce({ data: { data: [], total: 20, totalPages: 1 } })
    .mockResolvedValue(page)
  const { wrapper, router } = await open('/admin/dashboard?tab=products&page=2')
  await wrapper.get('[role=alert] button').trigger('click')
  await flushPromises()
  vi.stubGlobal('confirm', vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true))
  const trash = wrapper.get('[aria-label="주차장등 삭제"]')
  await trash.trigger('click')
  expect(api.productsAPI.delete).not.toHaveBeenCalled()
  await trash.trigger('click')
  await flushPromises()
  expect(api.productsAPI.delete).toHaveBeenCalledWith('p1')
  expect(router.currentRoute.value.query.page).toBeUndefined()
  expect(api.productsAPI.getPaginated).toHaveBeenLastCalledWith(1, 20, '')
})
it('인증서 구분과 발급기관 검색을 조합한다', async () => {
  api.certificatesAPI.getAll.mockResolvedValue({
    data: [
      { id: 'cert1', name: '형식 인증', issuingOrganization: '기관명', category: '품질' },
      { id: 'cert2', name: '성능 인증', issuingOrganization: '기관명', category: '성능' },
    ],
  })
  const { wrapper, router } = await open('/admin/dashboard?tab=certificates')
  await wrapper.get('input').setValue('기관')
  await wrapper.get('select').setValue('성능')
  await flushPromises()
  expect(wrapper.text()).toContain('성능 인증')
  expect(wrapper.text()).not.toContain('형식 인증')
  expect(router.currentRoute.value.query).toMatchObject({ group: '성능', q: '기관' })
})
it('세션 확인 응답을 받은 뒤 한 번만 로그인 요청을 보낸다', async () => {
  let expire!: () => void
  let finish!: () => void
  api.authAPI.session.mockReturnValue(
    new Promise((_, reject) => {
      expire = () => reject({ response: { status: 401 } })
    }),
  )
  api.authAPI.login.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve
    }),
  )
  const { wrapper, router } = await open('/admin/login')
  await wrapper.get('#username').setValue('admin')
  await wrapper.get('#password').setValue('example')
  expect(wrapper.get('button[type=submit]').attributes('disabled')).toBeDefined()
  await wrapper.get('form').trigger('submit')
  expect(api.authAPI.login).not.toHaveBeenCalled()
  expire()
  await flushPromises()
  expect(wrapper.get('button[type=submit]').attributes('disabled')).toBeUndefined()
  await wrapper.get('form').trigger('submit')
  await wrapper.get('form').trigger('submit')
  expect(api.authAPI.login).toHaveBeenCalledTimes(1)
  finish()
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/admin/dashboard')
})
