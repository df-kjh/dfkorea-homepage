<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { menuItems, kindaUrl, blogUrl } from './publicLinks'

const route = useRoute()
const isMenuOpen = ref(false)
const menuToggle = ref<HTMLButtonElement | null>(null)
const navigation = ref<HTMLElement | null>(null)
const heroVisible = ref(true)
const tone = computed(() => (heroVisible.value && !isMenuOpen.value ? 'ink' : 'paper'))
const isActive = (path: string) => route.path === path || route.path.startsWith(`${path}/`)
let mounted = false
let isDesktop = false
let observationVersion = 0
let heroObserver: IntersectionObserver | null = null
let domObserver: MutationObserver | null = null
let observedHero: HTMLElement | null = null

function closeMenu(returnFocus = false) {
  isMenuOpen.value = false
  if (returnFocus) menuToggle.value?.focus()
}
function handleEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && isMenuOpen.value) {
    event.preventDefault()
    closeMenu(true)
  }
}
function handleOutside(event: PointerEvent) {
  if (isMenuOpen.value && event.target instanceof Node && !navigation.value?.contains(event.target))
    closeMenu()
}
function handleFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !navigation.value?.contains(event.relatedTarget))
    closeMenu()
}
function handleResize() {
  const desktop = window.innerWidth >= 768
  if (isDesktop !== desktop) closeMenu()
  isDesktop = desktop
}
function updateHeroPosition() {
  // The hero stays pinned while the camera moves. Only switch to the paper
  // header when the image itself moves out from behind the navigation.
  if (!observedHero) return
  const rect = observedHero.getBoundingClientRect()
  heroVisible.value = rect.bottom > 80 && rect.top < window.innerHeight
}
function disconnectHero() {
  heroObserver?.disconnect()
  domObserver?.disconnect()
  heroObserver = null
  domObserver = null
  observedHero = null
}
async function observeHero() {
  const version = ++observationVersion
  disconnectHero()
  heroVisible.value = true
  if (!mounted) return
  await nextTick()
  if (!mounted || version !== observationVersion) return
  const root = document.getElementById('public-content') || document.body
  const refresh = () => {
    if (!mounted || version !== observationVersion) return
    // Nuxt may still have a departing page mounted while resolving a new route.
    const hero = root.querySelector<HTMLElement>(
      route.path === '/' ? '[data-light-hero]' : '[data-page-hero]',
    )
    if (hero === observedHero) {
      if (!hero) heroVisible.value = false
      return
    }
    heroObserver?.disconnect()
    observedHero = hero
    if (!hero) {
      heroVisible.value = false
      return
    }
    updateHeroPosition()
    if (typeof IntersectionObserver !== 'undefined') {
      heroObserver = new IntersectionObserver(
        (entries) => {
          if (observedHero === hero && version === observationVersion)
            heroVisible.value = Boolean(entries[0]?.isIntersecting)
        },
        { rootMargin: '-80px 0px 0px 0px', threshold: 0 },
      )
      heroObserver.observe(hero)
    }
  }
  refresh()
  // Nuxt can resolve the incoming page after the route watch. Observe DOM
  // replacement so returning to an async home never keeps an old Hero target.
  domObserver = new MutationObserver(refresh)
  domObserver.observe(root, { childList: true, subtree: true })
}
watch(
  () => route.path,
  () => {
    closeMenu()
    void observeHero()
  },
  { flush: 'post' },
)
onMounted(() => {
  mounted = true
  handleResize()
  document.addEventListener('keydown', handleEscape)
  document.addEventListener('pointerdown', handleOutside, { passive: true })
  window.addEventListener('resize', handleResize, { passive: true })
  if (typeof IntersectionObserver === 'undefined')
    window.addEventListener('scroll', updateHeroPosition, { passive: true })
  void observeHero()
})
onBeforeUnmount(() => {
  mounted = false
  observationVersion++
  disconnectHero()
  document.removeEventListener('keydown', handleEscape)
  document.removeEventListener('pointerdown', handleOutside)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('scroll', updateHeroPosition)
})
</script>

<template>
  <header
    ref="navigation"
    @focusout="handleFocusOut"
    class="public-nav"
    data-site-header
    :data-tone="tone"
  >
    <div class="public-nav__bar public-container">
      <NuxtLink to="/" class="public-brand" aria-label="DF KOREA, 홈" @click="closeMenu()">
        <img
          class="public-brand__logo"
          src="/branding/df-korea-logo-white.png"
          alt="DF KOREA — DEAR FRIEND KOREA"
          width="128"
          height="64"
        />
      </NuxtLink>
      <nav class="public-nav__desktop" aria-label="주요 메뉴">
        <NuxtLink
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          :aria-current="isActive(item.path) ? 'page' : undefined"
          :class="{ 'is-current': isActive(item.path) }"
          >{{ item.label }}</NuxtLink
        >
      </nav>
      <div class="public-nav__tools">
        <a
          class="public-nav__kinda"
          :href="kindaUrl"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="킨다 스마트 조명 (새 창)"
          >킨다
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 13 13 3M4 3h9v9" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </a>
        <button
          ref="menuToggle"
          class="public-nav__toggle"
          type="button"
          data-menu-toggle
          :aria-expanded="isMenuOpen"
          aria-controls="public-mobile-navigation"
          :aria-label="isMenuOpen ? '메뉴 닫기' : '메뉴 열기'"
          @click="isMenuOpen = !isMenuOpen"
        >
          <span aria-hidden="true"></span><span aria-hidden="true"></span>
        </button>
      </div>
    </div>
    <nav
      v-show="isMenuOpen"
      id="public-mobile-navigation"
      class="public-nav__mobile public-container"
      aria-label="전체 메뉴"
    >
      <NuxtLink
        v-for="(item, index) in menuItems"
        :key="item.path"
        :to="item.path"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        :class="{ 'is-current': isActive(item.path) }"
        @click="closeMenu()"
        ><span class="public-nav__number" aria-hidden="true">0{{ index + 1 }}</span
        >{{ item.label }}<span aria-hidden="true">↗</span></NuxtLink
      >
      <div class="public-nav__secondary">
        <NuxtLink to="/about#history" @click="closeMenu()">회사 연혁</NuxtLink>
        <a :href="blogUrl" target="_blank" rel="noopener noreferrer" @click="closeMenu()"
          >네이버 블로그 ↗</a
        >
      </div>
    </nav>
  </header>
</template>

<style scoped>
.public-nav {
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  color: var(--df-ink);
  background: rgb(255 255 255 / 96%);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--df-line);
  transition:
    background-color 0.22s,
    color 0.22s,
    border-color 0.22s;
}
.public-nav[data-tone='ink'] {
  color: white;
  /* The masthead may include a white product photo behind the fixed links.
     Keep a dark layer through the logo and text, then fade at the bottom. */
  background: linear-gradient(#080f1cd9, #080f1cbf 65%, #080f1c94);
  backdrop-filter: none;
  border-bottom-color: rgb(255 255 255 / 15%);
}
.public-nav__bar {
  height: var(--df-header-height);
  display: grid;
  align-items: center;
  grid-template-columns: 1fr auto 1fr;
}
.public-brand {
  justify-self: start;
  /* The official PNG includes transparent margins on all four sides. */
  margin-left: -10px;
}
.public-brand__logo {
  width: auto;
  height: 68px;
}
.public-nav[data-tone='paper'] .public-brand__logo {
  filter: brightness(0);
}
.public-nav a {
  text-decoration: none;
  color: inherit;
  line-height: 1.4;
  letter-spacing: -0.025em;
  font-weight: 550;
}
.public-nav__desktop,
.public-nav__tools,
.public-nav__kinda,
.public-nav__secondary {
  display: flex;
  align-items: center;
}
.public-nav__desktop {
  gap: clamp(32px, 4vw, 72px);
}
.public-nav__desktop a,
.public-nav__secondary a {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 44px;
  font-size: var(--df-font-control);
}
.public-nav__desktop a::after {
  content: '';
  position: absolute;
  inset: auto 0 2px;
  height: 2px;
  background: currentColor;
  transform: scaleX(0);
  transition: transform 0.2s;
}
.public-nav__desktop a:is(:hover, .is-current)::after {
  transform: scaleX(1);
}
.public-nav a.is-current,
.public-nav__mobile a:hover {
  color: var(--df-accent);
}
.public-nav[data-tone='ink'] a.is-current {
  color: white;
}
.public-nav[data-tone='ink'] a.is-current::after {
  background: #94bcff;
}
.public-nav__tools {
  justify-self: end;
  gap: clamp(16px, 2vw, 32px);
}
.public-nav__kinda {
  gap: 8px;
  font-size: 15px;
  min-height: 44px;
}
.public-nav__kinda svg {
  transition: transform 0.2s;
}
.public-nav__kinda:hover svg {
  transform: translate(2px, -2px);
}
.public-nav__toggle {
  position: relative;
  width: 44px;
  height: 44px;
  margin-right: -8px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.public-nav__toggle span {
  position: absolute;
  inset: 50% 8px auto;
  height: 2px;
  background: currentColor;
  transition: transform 0.2s;
}
.public-nav__toggle span:first-child {
  transform: translateY(-5px);
}
.public-nav__toggle span:last-child {
  transform: translateY(4px);
}
.public-nav__toggle[aria-expanded='true'] span:first-child {
  transform: rotate(45deg);
}
.public-nav__toggle[aria-expanded='true'] span:last-child {
  transform: rotate(-45deg);
}
.public-nav__mobile {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0 6vw;
  padding-block: 24px 32px;
  max-height: calc(100dvh - var(--df-header-height) - 1px);
  overflow: auto;
  overscroll-behavior: contain;
}
.public-nav__mobile > a {
  display: flex;
  align-items: center;
  gap: 22px;
  padding-block: 20px;
  border-bottom: 1px solid var(--df-line);
  font-size: clamp(24px, 2.3vw, 36px);
}
.public-nav__mobile > a > span:last-child {
  margin-left: auto;
  font-weight: 400;
}
.public-nav__number {
  color: var(--df-muted);
  font-size: 13px;
}
.public-nav__secondary {
  grid-column: 1/-1;
  gap: 24px;
  margin-top: 16px;
}
.public-nav[data-tone='ink'] :is(a, button):focus-visible {
  outline-color: white;
}
@media (max-width: 767px) {
  .public-nav__bar {
    grid-template-columns: 1fr auto;
  }
  .public-brand__logo {
    height: 54px;
  }
  .public-nav__desktop {
    display: none;
  }
  .public-nav__mobile {
    grid-template-columns: 1fr;
    padding-block: 0 16px;
  }
  .public-nav__mobile > a {
    padding-block: 16px;
  }
}
</style>
