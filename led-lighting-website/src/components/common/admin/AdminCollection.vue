<script setup lang="ts">
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Trash2,
  Pencil,
  ImageOff,
  RotateCcw,
} from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'
import type { CollectionResult, CollectionRow } from './collection-types'

const props = defineProps<{
  section: 'products' | 'posts' | 'certificates'
  name: string
  placeholder: string
  columns: [string, string, string]
  load: (page: number, query: string, group: string) => Promise<CollectionResult>
  remove: (id: string) => Promise<unknown>
}>()
const router = useRouter()
const route = useRoute()
const toast = useToast()
const tab = props.section === 'posts' ? 'news' : props.section
const query = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const group = computed(() => (typeof route.query.group === 'string' ? route.query.group : ''))
const page = computed(() => {
  const n = Number(route.query.page)
  return Number.isSafeInteger(n) && n > 0 ? n : 1
})
const draft = ref(query.value)
const result = ref<CollectionResult>()
const busy = ref(true)
const error = ref(false)
const deleting = ref('')
const pages = computed(() => {
  const count = Math.min(result.value?.totalPages || 0, 5)
  const start = Math.max(1, Math.min(page.value - 2, (result.value?.totalPages || 0) - count + 1))
  return Array.from({ length: count }, (_, i) => start + i)
})
function editor(id: string) {
  return {
    path: '/admin/' + props.section + '/' + encodeURIComponent(id),
    query: { ...route.query, from: tab },
  }
}
function change(next = 1, q = query.value, category = group.value) {
  draft.value = q
  const target = {
    path: route.path,
    query: {
      tab,
      page: next === 1 ? undefined : String(next),
      q: q || undefined,
      group: category || undefined,
    },
  }
  if (router.resolve(target).fullPath === route.fullPath) return refresh()
  return router.replace(target)
}
// Discard earlier responses when a search, page change or navigation overtakes a request.
let version = 0
async function refresh() {
  const request = ++version
  busy.value = true
  error.value = false
  try {
    const data = await props.load(page.value, query.value, group.value)
    if (request !== version) return
    const last = Math.max(1, data.totalPages)
    if (page.value > last) {
      await change(last)
      return
    }
    result.value = data
  } catch {
    if (request === version) error.value = true
  } finally {
    if (request === version) busy.value = false
  }
}
async function removeRow(row: CollectionRow) {
  if (
    deleting.value ||
    !confirm('“' + row.title + '” 항목을 삭제할까요? 삭제 후에는 복구할 수 없습니다.')
  )
    return
  deleting.value = row.id
  try {
    await props.remove(row.id)
    toast.success('삭제했습니다.')
    if (active) await refresh()
  } catch {
    toast.error('삭제하지 못했습니다. 다시 시도해 주세요.')
  } finally {
    deleting.value = ''
  }
}
let active = false
onMounted(() => {
  active = true
  refresh()
})
onBeforeUnmount(() => {
  active = false
  version++
})
watch(
  () => route.fullPath,
  () => {
    if (!active || route.path !== '/admin/dashboard' || (route.query.tab || 'products') !== tab)
      return
    draft.value = query.value
    refresh()
  },
)
</script>
<template>
  <section class="collection">
    <div class="heading">
      <h1 class="adm-title">{{ name }} 관리</h1>
      <div v-if="$slots.tools" class="tools"><slot name="tools" :refresh="refresh" /></div>
      <RouterLink :to="editor('new')" class="adm-button is-primary"
        ><Plus :size="17" />{{ name }} 등록</RouterLink
      >
    </div>
    <div class="adm-panel">
      <div class="filters">
        <span class="count" aria-live="polite"
          >{{ query || group ? '검색 결과' : '전체' }}
          <strong>{{ busy || error ? '…' : result?.total.toLocaleString('ko-KR') }}</strong
          >건</span
        >
        <form role="search" @submit.prevent="change(1, draft.trim())">
          <select
            v-if="result?.categories"
            :value="group"
            aria-label="구분"
            @change="change(1, draft.trim(), ($event.target as HTMLSelectElement).value)"
          >
            <option value="">전체 구분</option>
            <option v-for="item in result.categories" :key="item">{{ item }}</option>
          </select>
          <label class="search"
            ><Search :size="18" /><input
              type="search"
              :aria-label="placeholder"
              :placeholder="placeholder"
              v-model="draft"
          /></label>
          <button type="submit" class="adm-button">검색</button>
          <button
            v-if="query || group"
            type="button"
            class="adm-button reset"
            title="검색 초기화"
            aria-label="검색 초기화"
            @click="change(1, '', '')"
          >
            <RotateCcw :size="17" />
          </button>
        </form>
      </div>
      <div v-if="busy" class="message" role="status">목록을 불러오는 중입니다.</div>
      <div v-else-if="error" class="message" role="alert">
        목록을 불러오지 못했습니다.<button class="adm-button" @click="refresh">다시 시도</button>
      </div>
      <div v-else-if="!result?.rows.length" class="message" role="status">
        {{ query || group ? '검색 결과가 없습니다.' : '아직 등록된 항목이 없습니다.' }}
      </div>
      <template v-else>
        <table :aria-label="name + ' 목록'">
          <thead>
            <tr>
              <th>{{ columns[0] }}</th>
              <th>구분</th>
              <th>{{ columns[1] }}</th>
              <th>{{ columns[2] }}</th>
              <th>작업</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in result.rows" :key="row.id">
              <td>
                <RouterLink class="identity" :to="editor(row.id)">
                  <span class="thumb"
                    ><ImageOff :size="18" /><img
                      v-if="row.image"
                      :key="row.image"
                      :class="{ cover: section === 'posts' }"
                      loading="lazy"
                      :src="row.image"
                      alt=""
                      @error="($event.target as HTMLImageElement).hidden = true"
                  /></span>
                  <span class="text"
                    ><strong>{{ row.title }}</strong
                    ><small
                      ><b v-if="row.flag">{{ row.flag }}</b
                      >{{ row.subtitle }}</small
                    ></span
                  >
                </RouterLink>
              </td>
              <td>
                <span class="category">{{ row.category }}</span>
              </td>
              <td>
                <span class="mobile">{{ columns[1] }} </span>{{ row.meta }}
              </td>
              <td>
                <span class="mobile">{{ columns[2] }} </span>{{ row.value }}
              </td>
              <td>
                <div class="actions">
                  <RouterLink
                    :to="editor(row.id)"
                    :aria-label="row.title + ' 수정'"
                    class="adm-button"
                    ><Pencil :size="15" />수정</RouterLink
                  >
                  <button
                    class="trash"
                    title="삭제"
                    :aria-label="row.title + ' 삭제'"
                    :disabled="!!deleting"
                    @click="removeRow(row)"
                  >
                    <Trash2 :size="17" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <nav v-if="result.totalPages > 1" aria-label="페이지 이동">
          <button aria-label="이전 페이지" :disabled="page === 1" @click="change(page - 1)">
            <ChevronLeft :size="18" />
          </button>
          <button
            v-for="n in pages"
            :key="n"
            :aria-current="page === n ? 'page' : undefined"
            @click="change(n)"
          >
            {{ n }}
          </button>
          <button
            aria-label="다음 페이지"
            :disabled="page === result.totalPages"
            @click="change(page + 1)"
          >
            <ChevronRight :size="18" />
          </button>
        </nav>
      </template>
    </div>
  </section>
</template>
<style scoped>
.collection {
  font-size: 14px;
}
.heading,
.tools,
.filters,
form,
.identity,
.actions,
nav {
  display: flex;
  gap: 8px;
  align-items: center;
}
.heading {
  margin-bottom: 24px;
}
h1 {
  margin-right: auto;
}
.tools :deep(svg) {
  color: var(--adm-blue);
}
.filters {
  padding: 18px 22px;
  justify-content: space-between;
  border-bottom: 1px solid var(--adm-line);
  flex-wrap: wrap;
}
.count {
  font-weight: 550;
  color: var(--adm-muted);
  white-space: nowrap;
}
.count strong {
  color: var(--adm-blue);
  margin-left: 4px;
}
.search,
select {
  height: 42px;
  border: 1px solid #cdd6e3;
  border-radius: 8px;
}
.search {
  display: flex;
  align-items: center;
  width: 300px;
  min-width: 0;
  gap: 10px;
  padding-inline: 12px;
  color: var(--adm-muted);
}
.search:focus-within {
  border-color: var(--adm-blue);
  box-shadow: 0 0 0 3px #234ed51c;
}
.search input {
  min-width: 0;
  width: 100%;
  height: 100%;
  color: var(--adm-ink);
  outline: none;
  background: transparent;
}
.search input::placeholder {
  color: #69788d;
}
select {
  max-width: 165px;
  padding: 0 12px;
  background: white;
}
.reset {
  padding: 0;
  color: var(--adm-muted);
}
.message {
  display: grid;
  justify-items: center;
  gap: 16px;
  padding: 88px 12px;
  text-align: center;
  color: var(--adm-muted);
}
table {
  width: 100%;
  table-layout: fixed;
  text-align: left;
}
th,
td {
  padding: 14px 10px;
  overflow-wrap: anywhere;
}
th {
  font-weight: 600;
  font-size: 13px;
  color: var(--adm-muted);
  background: #f8f9fc;
  padding-block: 12px;
}
th:first-child,
td:first-child {
  padding-left: 22px;
}
th:nth-child(2) {
  width: 16%;
}
th:nth-child(3) {
  width: 13%;
}
th:nth-child(4) {
  width: 114px;
}
th:last-child,
td:last-child {
  width: 152px;
  text-align: center;
  padding-right: 18px;
}
tbody tr,
nav {
  border-top: 1px solid #e8ecf2;
}
tbody tr:hover {
  background: #fafbfe;
}
.identity {
  gap: 16px;
  color: var(--adm-ink);
}
.identity:hover {
  color: var(--adm-blue);
  opacity: 1;
}
.thumb {
  position: relative;
  display: grid;
  place-items: center;
  width: 68px;
  height: 54px;
  border: 1px solid #e5e9f1;
  border-radius: 7px;
  background: #fff;
  overflow: hidden;
  flex: none;
  color: #9ba6b9;
}
.thumb img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: white;
}
.thumb img[hidden] {
  display: none;
}
.thumb .cover {
  object-fit: cover;
}
.text {
  min-width: 0;
}
.text strong {
  font-size: 15px;
  font-weight: 650;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.text small {
  display: block;
  font-size: 13px;
  margin-top: 3px;
  color: var(--adm-muted);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.text b {
  font-weight: 600;
  color: var(--adm-blue);
  margin-right: 8px;
}
.category {
  font-size: 13px;
  font-weight: 550;
  background: #eef2f7;
  color: #465770;
  padding: 4px 9px;
  border-radius: 6px;
  display: inline-block;
}
.actions {
  justify-content: center;
  gap: 4px;
}
.actions .adm-button {
  min-height: 40px;
  font-size: 13px;
  padding-inline: 12px;
}
.trash,
nav button {
  display: grid;
  place-items: center;
  border-radius: 8px;
  color: var(--adm-muted);
}
.trash:hover {
  background: #fff0f1;
  color: #b42736;
}
nav {
  padding: 16px 0;
  justify-content: center;
  gap: 2px;
}
nav button:hover {
  background: var(--adm-bg);
}
nav [aria-current] {
  color: var(--adm-blue);
  font-weight: 700;
  background: #eaf0ff;
}
nav button:disabled {
  opacity: 0.35;
}
.mobile {
  display: none;
}
@media (max-width: 780px) {
  .heading {
    flex-wrap: wrap;
    margin-bottom: 18px;
  }
  .tools {
    order: 3;
    width: 100%;
    margin-top: 8px;
    flex-wrap: wrap;
  }
  .tools :deep(button) {
    flex: auto;
    padding-inline: 8px;
    font-size: 13px;
    min-height: 44px;
    gap: 4px;
  }
  .filters {
    padding: 14px;
    gap: 10px;
  }
  form {
    flex-wrap: wrap;
    width: 100%;
  }
  .search {
    flex: 1;
    height: 44px;
    gap: 6px;
  }
  input {
    font-size: 16px;
  }
  input::placeholder {
    font-size: 13px;
  }
  select {
    width: 100%;
    max-width: none;
    height: 44px;
    font-size: 16px;
  }
  table,
  tbody,
  td {
    display: block;
  }
  thead {
    display: none;
  }
  tbody tr {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    padding: 16px;
  }
  tbody tr:first-child {
    border-top: 0;
  }
  td,
  td:first-child,
  td:last-child {
    width: auto;
    padding: 0;
    font-size: 13px;
  }
  td:first-child {
    width: 100%;
  }
  td:last-child {
    margin-left: auto;
  }
  .identity {
    gap: 12px;
  }
  .mobile {
    display: inline;
    color: var(--adm-muted);
  }
  .actions .adm-button {
    min-height: 44px;
  }
  .thumb {
    width: 60px;
  }
  nav button {
    min-width: 0;
    width: min(12vw, 44px);
  }
}
</style>
