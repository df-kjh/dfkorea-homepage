<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ExternalLink, LogOut, Package, Newspaper, FileBadge, CalendarDays } from 'lucide-vue-next'
import { authAPI } from '@/api'
import { useToast } from '@/composables/useToast'
import ProductManagement from '@/components/admin/ProductManagement.vue'
import PostManagement from '@/components/admin/PostManagement.vue'
import CertificateManagement from '@/components/admin/CertificateManagement.vue'
import TenderManagement from '@/components/admin/TenderManagement.vue'
const router = useRouter()
const route = useRoute()
const toast = useToast()
const loggingOut = ref(false)
const tabs = [
  { id: 'products', label: '제품', icon: Package, view: ProductManagement },
  { id: 'news', label: '소식', icon: Newspaper, view: PostManagement },
  { id: 'certificates', label: '인증서', icon: FileBadge, view: CertificateManagement },
  { id: 'tenders', label: '입찰 공고', icon: CalendarDays, view: TenderManagement },
] as const
// Legacy settings links pointed to an empty placeholder. Open the product workspace instead.
const current = computed(() => tabs.find((tab) => tab.id === route.query.tab) ?? tabs[0])
async function logout() {
  if (loggingOut.value || !confirm('로그아웃하시겠습니까?')) return
  loggingOut.value = true
  try {
    await authAPI.logout()
    await router.replace('/admin/login')
  } catch {
    toast.error('로그아웃하지 못했습니다. 다시 시도해 주세요.')
  } finally {
    loggingOut.value = false
  }
}
</script>
<template>
  <div class="admin-workspace">
    <aside class="workspace-nav">
      <div class="workspace-brand">
        <img width="517" height="338" src="/branding/df-korea-logo-clear.webp" alt="디에프코리아" />
        <span>관리자</span>
      </div>
      <nav aria-label="관리 메뉴">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.id"
          :to="{ path: '/admin/dashboard', query: { tab: tab.id } }"
          custom
          v-slot="{ href, navigate }"
        >
          <a
            :href="href"
            :aria-current="tab.id === current.id ? 'page' : undefined"
            :class="{ selected: tab.id === current.id }"
            @click="navigate"
          >
            <component :is="tab.icon" :size="19" aria-hidden="true" />{{ tab.label }}
          </a>
        </RouterLink>
      </nav>
      <div class="workspace-actions">
        <a href="/" target="_blank" rel="noopener noreferrer" aria-label="홈페이지 보기 (새 창)">
          <ExternalLink :size="17" /><span>홈페이지 보기</span>
        </a>
        <button type="button" aria-label="로그아웃" :disabled="loggingOut" @click="logout">
          <LogOut :size="17" /><span>로그아웃</span>
        </button>
      </div>
    </aside>
    <div class="workspace-body">
      <component :is="current.view" />
    </div>
  </div>
</template>
<style scoped>
.admin-workspace {
  --sidebar: 224px;
  min-height: 100svh;
}
.workspace-nav {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 25;
  background: white;
  display: flex;
  flex-direction: column;
  width: var(--sidebar);
  padding: 20px 16px;
  border-right: 1px solid var(--adm-line);
  overflow-y: auto;
}
.workspace-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 9px 35px;
}
.workspace-brand img {
  width: 88px;
}
.workspace-brand span {
  color: var(--adm-muted);
  font-size: 14px;
  font-weight: 600;
  padding-left: 14px;
  border-left: 1px solid var(--adm-line);
}
.workspace-actions {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--adm-line);
}
.workspace-nav nav {
  display: grid;
  gap: 5px;
  margin-bottom: 28px;
}
.workspace-nav a,
.workspace-actions button {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 12px;
  padding: 0 16px;
  min-height: 46px;
  border-radius: 8px;
  color: var(--adm-muted);
  font-size: 15px;
  font-weight: 550;
  white-space: nowrap;
  transition: background 0.15s;
}
.workspace-actions a,
.workspace-actions button {
  font-size: 14px;
}
.workspace-nav a:hover,
.workspace-actions button:hover {
  opacity: 1;
  background: var(--adm-bg);
  color: var(--adm-ink);
}
.workspace-nav nav .selected {
  background: #eaf0ff;
  color: var(--adm-blue);
  font-weight: 700;
}
.workspace-body {
  margin-left: var(--sidebar);
  padding: clamp(28px, 3.2vw, 62px);
  min-width: 0;
}
.workspace-body > :deep(*) {
  max-width: 1480px;
  margin-inline: auto;
}
@media (max-width: 1023px) {
  .workspace-nav {
    position: sticky;
    top: 0;
    display: grid;
    grid-template-columns: 1fr auto;
    width: 100%;
    border: 0;
    border-bottom: 1px solid var(--adm-line);
    padding: 4px 20px 0;
  }
  .workspace-brand {
    margin: 0;
    gap: 8px;
  }
  .workspace-brand img {
    width: 73px;
    margin-left: -6px;
  }
  .workspace-brand span {
    font-size: 13px;
    padding-left: 10px;
  }
  .workspace-actions {
    display: flex;
    align-items: center;
    grid-column: 2;
    grid-row: 1;
    border-top: 0;
    padding: 0;
    margin: 0;
  }
  .workspace-actions a,
  .workspace-actions button {
    padding: 0 9px;
    font-size: 13px;
    gap: 5px;
    justify-content: center;
  }
  .workspace-nav nav {
    display: flex;
    gap: 24px;
    margin: 0;
    grid-column: 1/-1;
  }
  .workspace-nav nav a {
    width: auto;
    min-height: 44px;
    font-size: 14px;
    gap: 7px;
    justify-content: center;
    border-radius: 0;
    border-bottom: 3px solid transparent;
    padding: 0 5px;
  }
  .workspace-nav nav .selected {
    background: transparent;
    border-bottom-color: currentColor;
  }
  .workspace-body {
    margin-left: 0;
    padding: 25px 20px 48px;
  }
}
@media (max-width: 600px) {
  .workspace-nav {
    padding-inline: 16px;
  }
  .workspace-actions span,
  .workspace-nav nav svg {
    display: none;
  }
  .workspace-actions a {
    min-width: 44px;
  }
  .workspace-nav nav {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0;
  }
  .workspace-nav nav a {
    padding: 0;
  }
  .workspace-body {
    padding: 22px 14px 42px;
  }
}
@media (max-height: 520px) and (max-width: 1023px) {
  .workspace-nav {
    position: static;
  }
}
</style>
