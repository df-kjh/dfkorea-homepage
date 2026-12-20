<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useQuoteDraft } from '@/composables/useQuoteDraft'
import QuoteIcon from '@/components/common/quote/QuoteIcon.vue'
import QuoteDialog from '@/components/common/quote/QuoteDialog.vue'
import QuoteItemList from './QuoteItemList.vue'
import CompanyStep from './CompanyStep.vue'
import ProductStep from './ProductStep.vue'
import ReviewStep from './ReviewStep.vue'
import SuccessState from './SuccessState.vue'
const { draft, close, next, submit, isVerified, restore, removeItem, canUndo, undoRemove } =
  useQuoteDraft()
const panel = ref<HTMLElement>()
const product = ref<InstanceType<typeof ProductStep>>()
const company = ref<InstanceType<typeof CompanyStep>>()
const cart = ref(false)
const mobile = ref(false)
const toast = ref('')
const step = computed(() => draft.step)
const items = computed(() => draft.items)
const pending = computed(() => !!draft.pendingSubmission)
const total = computed(() => items.value.reduce((n, item) => n + item.quantity, 0))
const cta = computed(() => {
  if (draft.busy) return step.value === 3 ? '접수 확인 중…' : '처리 중…'
  if (pending.value) return '접수 결과 다시 확인'
  if (step.value === 1) return '정보 입력하기'
  if (step.value === 2) return isVerified() ? '요청 내용 확인' : '사업자 확인 후 다음'
  return isVerified() ? '견적 요청 보내기' : '사업자 다시 확인'
})
const hint = computed(
  () =>
    [
      '',
      '접수 시 사업자등록증 정보가 필요합니다.',
      '확인 후 요청 내용을 검토할 수 있습니다.',
      pending.value
        ? '같은 요청의 접수 여부만 다시 확인합니다.'
        : '담당자가 검토 후 이메일로 안내드립니다.',
    ][step.value],
)
let timer: ReturnType<typeof setTimeout>
let media: MediaQueryList | null = null
let restoreBackground: (() => void) | null = null
function syncBackground() {
  restoreBackground?.()
  restoreBackground = null
  if (!draft.open) return
  const overflow = document.body.style.overflow
  const nodes = Array.from(document.body.children).filter(
    (node) => node instanceof HTMLElement && node.id !== 'quote-widget',
  ) as HTMLElement[]
  const previous = nodes.map((node) => node.inert)
  nodes.forEach((node) => {
    node.inert = true
  })
  document.body.style.overflow = 'hidden'
  restoreBackground = () => {
    nodes.forEach((node, index) => {
      node.inert = previous[index]!
    })
    document.body.style.overflow = overflow
  }
}
function viewport() {
  if (!panel.value) return
  const visual = window.visualViewport
  panel.value.style.setProperty('--q-viewport-top', (visual?.offsetTop || 0) + 'px')
  panel.value.style.setProperty('--q-viewport-height', `${visual?.height || window.innerHeight}px`)
  panel.value.style.setProperty(
    '--q-keyboard-offset',
    `${Math.max(0, window.innerHeight - (visual?.height || window.innerHeight) - (visual?.offsetTop || 0))}px`,
  )
}
function syncMedia() {
  mobile.value = media?.matches ?? false
  if (!mobile.value) cart.value = false
  viewport()
}
function keyboard(event: KeyboardEvent) {
  if (!draft.open || panel.value?.querySelector('dialog[open]')) return
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = Array.from(
    panel.value.querySelectorAll<HTMLElement>(
      'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]',
    ),
  ).filter(
    (node) =>
      node.getClientRects().length && !node.closest('[inert]') && !node.matches(':disabled'),
  )
  const first = focusable[0],
    last = focusable.at(-1)
  if (!first || !last) {
    event.preventDefault()
    panel.value.focus()
    return
  }
  if (
    event.shiftKey &&
    (document.activeElement === first || document.activeElement === panel.value)
  ) {
    event.preventDefault()
    last.focus()
  } else if (
    !event.shiftKey &&
    (document.activeElement === last || !panel.value.contains(document.activeElement))
  ) {
    event.preventDefault()
    first.focus()
  }
}
function notify(message: string) {
  clearTimeout(timer)
  toast.value = message
  timer = setTimeout(
    () => {
      toast.value = ''
    },
    canUndo() ? 10000 : 4200,
  )
}
async function remove(id: string) {
  if (await removeItem(id)) notify('목록에서 삭제했습니다.')
}
function undo() {
  if (undoRemove()) notify('제품을 복원했습니다.')
}
async function edit(index: number) {
  cart.value = false
  await nextTick()
  product.value?.edit(index)
}
async function custom() {
  cart.value = false
  await nextTick()
  product.value?.custom()
}
function go(n: number) {
  if (draft.busy || pending.value || n >= step.value || (n !== 1 && n !== 2)) return
  draft.error = ''
  draft.step = n
}
async function advance() {
  if (draft.busy || !items.value.length) return
  const invalid = panel.value?.querySelector<HTMLInputElement>('.qty-wrap:has(.error) input')
  if (invalid) {
    invalid.focus()
    return
  }
  cart.value = false
  if (step.value === 3) {
    if (!pending.value && !isVerified()) return go(2)
    return submit()
  }
  draft.error = ''
  if (step.value === 2 && !company.value?.validate()) return
  await next()
}
function focusHeading() {
  panel.value?.scrollTo({ top: 0 })
  const heading = panel.value?.querySelector<HTMLElement>('h1') ?? panel.value
  heading?.focus({ preventScroll: true })
}
watch(
  () => draft.open,
  async (open) => {
    syncBackground()
    if (!open) {
      cart.value = false
      toast.value = ''
      return
    }
    await nextTick()
    viewport()
    focusHeading()
    if (draft.showCart && step.value === 1) {
      cart.value = mobile.value
      draft.showCart = false
    }
  },
)
watch([step, () => draft.reference], async () => {
  toast.value = ''
  cart.value = false
  if (!draft.open) return
  await nextTick()
  focusHeading()
})
watch(
  () => draft.error,
  async (error) => {
    if (!error || !draft.open) return
    await nextTick()
    if (panel.value?.querySelector('dialog[open]')) return
    panel.value?.querySelector<HTMLElement>('.q-warning')?.scrollIntoView({ block: 'center' })
  },
)
onMounted(() => {
  media = window.matchMedia('(max-width: 900px)')
  syncMedia()
  syncBackground()
  media.addEventListener('change', syncMedia)
  document.addEventListener('keydown', keyboard)
  window.visualViewport?.addEventListener('resize', viewport)
  window.visualViewport?.addEventListener('scroll', viewport)
  void restore()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  restoreBackground?.()
  media?.removeEventListener('change', syncMedia)
  document.removeEventListener('keydown', keyboard)
  window.visualViewport?.removeEventListener('resize', viewport)
  window.visualViewport?.removeEventListener('scroll', viewport)
})
</script>
<template>
  <div
    id="quote-panel"
    v-show="draft.open"
    ref="panel"
    role="dialog"
    aria-modal="true"
    aria-label="온라인 견적"
    class="q-body"
    tabindex="-1"
  >
    <template v-if="draft.open">
      <header>
        <div class="wrap bar">
          <div class="brand">
            <img src="/branding/df-korea-logo-white.png" alt="디에프코리아" /><span
              >온라인 견적</span
            >
          </div>
          <nav aria-label="견적 순서" v-if="!draft.reference">
            <template v-for="(label, i) in ['제품 선택', '정보 입력', '요청 확인']" :key="label">
              <span v-if="i" class="line"></span>
              <button
                :class="{ passed: step > i + 1, now: step === i + 1 }"
                :aria-current="step === i + 1 ? 'step' : undefined"
                :disabled="step <= i + 1 || pending || draft.busy"
                @click="go(i + 1)"
              >
                <b
                  ><QuoteIcon v-if="step > i + 1" name="Check" /><template v-else>{{
                    i + 1
                  }}</template></b
                >{{ label }}
              </button>
            </template>
          </nav>
          <div class="guide">
            <button class="q-close" @click="close">닫기<QuoteIcon name="X" /></button>
          </div>
        </div>
      </header>
      <SuccessState v-if="draft.reference" />
      <main class="wrap" v-else>
        <div class="layout">
          <div class="q-content">
            <KeepAlive><ProductStep v-if="step === 1" ref="product" @saved="notify" /></KeepAlive>
            <CompanyStep v-if="step === 2" ref="company" @go="go" />
            <ReviewStep v-if="step === 3" @go="go" />
            <div v-if="draft.error" class="q-warning" role="alert">
              <strong>{{ draft.error }}</strong>
              <p>
                도움이 필요하시면 <a href="tel:0325282953">032-528-2953</a> 또는
                <a href="mailto:kymkjh2002@dfkorealed.com">이메일</a>로 문의해 주세요.
              </p>
            </div>
            <p v-if="step === 1" class="q-notice">
              이 탭에서 새로고침하면 카탈로그에서 담은 제품만 유지됩니다. 직접 입력한 내용과 사진은
              저장되지 않습니다.
            </p>
          </div>
          <aside v-if="!mobile">
            <div class="summary">
              <div class="row head">
                <h2>
                  <QuoteIcon :name="step === 3 ? 'ClipboardCheck' : 'ClipboardList'" />{{
                    step === 3 ? '요청 요약' : '견적 목록'
                  }}
                  <em v-if="step < 3">{{ items.length }}</em>
                </h2>
                <button v-if="step === 2" class="link" @click="go(1)">수정</button>
              </div>
              <template v-if="step < 3">
                <QuoteItemList
                  v-if="items.length"
                  :readonly="step !== 1"
                  @edit="edit"
                  @remove="remove"
                />
                <div v-else class="blank">
                  <QuoteIcon name="ShoppingBag" /><strong>아직 담은 제품이 없습니다</strong>
                  <p>제품 사진을 눌러 사양과 수량을 선택하세요.</p>
                </div>
              </template>
              <div v-else class="checks">
                <p>
                  <QuoteIcon :name="isVerified() || pending ? 'CircleCheck' : 'CircleAlert'" />{{
                    isVerified() || pending ? '사업자 정보 확인 완료' : '사업자 재확인 필요'
                  }}
                </p>
                <p><QuoteIcon name="CircleCheck" />개인정보 수집·이용 동의 완료</p>
                <small>회신 이메일</small><b>{{ draft.company.email }}</b>
              </div>
              <div class="row total">
                <span>총 수량</span>
                <div>
                  <small>{{ items.length }}품목</small> <strong>{{ total.toLocaleString() }}</strong
                  >개
                </div>
              </div>
              <button class="primary" @click="advance" :disabled="draft.busy || !items.length">
                {{ cta }}<QuoteIcon name="ArrowRight" />
              </button>
              <p class="muted">{{ hint }}</p>
            </div>
            <button v-if="step === 1" class="help" @click="custom">
              <span class="cam"><QuoteIcon name="Camera" /></span
              ><span class="grow"
                ><small>찾는 제품이 없으신가요?</small
                ><strong>사진·설명으로 직접 요청</strong></span
              ><QuoteIcon name="ChevronRight" />
            </button>
            <button v-else-if="!pending" class="back" @click="go(step - 1)">
              <QuoteIcon name="ArrowLeft" />이전 단계
            </button>
          </aside>
        </div>
        <div v-if="mobile" class="bottom">
          <button v-if="step < 3" class="basket" @click="cart = true">
            <QuoteIcon name="ClipboardList" /><span
              >{{ items.length }}품목 · {{ total.toLocaleString() }}개</span
            ><QuoteIcon name="ChevronUp" />
          </button>
          <button v-else-if="!pending" :disabled="draft.busy" @click="go(2)" aria-label="이전 단계">
            <QuoteIcon name="ChevronLeft" />
          </button>
          <button v-if="!items.length" class="primary" @click="custom">
            <QuoteIcon name="Camera" />직접 요청
          </button>
          <button v-else class="primary" :disabled="draft.busy" @click="advance">
            {{ cta }}<QuoteIcon name="ArrowRight" />
          </button>
        </div>
        <QuoteDialog v-if="cart" title="견적 목록" @close="cart = false">
          <QuoteItemList :readonly="step !== 1" @edit="edit" @remove="remove" />
          <div class="row total">
            <span>{{ items.length }}품목</span><strong>총 {{ total.toLocaleString() }}개</strong>
          </div>
          <div v-if="canUndo()" class="cart-actions" role="status">
            삭제했습니다. <button @click="undo">되돌리기</button>
          </div>
          <button v-if="step === 1" class="help" @click="custom">
            <QuoteIcon name="Camera" />사진·설명으로 직접 요청<QuoteIcon name="ChevronRight" />
          </button>
          <template #footer
            ><div class="row">
              <button class="secondary" v-if="step === 1 && items.length" @click="cart = false">
                제품 더 보기
              </button>
              <button
                class="primary"
                v-if="step === 1 && items.length"
                :disabled="draft.busy"
                @click="advance"
              >
                정보 입력하기
              </button>
              <button class="primary" v-else @click="cart = false">닫기</button>
            </div></template
          >
        </QuoteDialog>
      </main>
      <div v-if="toast && !cart" class="toast" role="status">
        {{ toast }} <button v-if="canUndo()" @click="undo">되돌리기</button>
      </div>
    </template>
  </div>
</template>
