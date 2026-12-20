<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from 'lucide-vue-next'
import { authAPI } from '@/api'
const router = useRouter()
const credentials = reactive({ username: '', password: '' })
const visible = ref(false)
const checkingSession = ref(true)
const loading = ref(false)
const error = ref('')
const username = ref<HTMLInputElement>()
const password = ref<HTMLInputElement>()
onMounted(async () => {
  // 초기 조회의 401 응답이 로그인 성공 후 도착하면 공통 인터셉터가 로그인 화면으로 다시 이동시킨다.
  // 세션 확인 중에는 입력을 허용하되 제출만 보류한다.
  try {
    const { data } = await authAPI.session()
    if (data.user && router.currentRoute.value.path === '/admin/login')
      await router.replace('/admin/dashboard')
  } catch {
    // 미인증 방문 시에는 401이 정상 응답이다.
  } finally {
    checkingSession.value = false
  }
})
async function login() {
  if (checkingSession.value || loading.value) return
  error.value = ''
  if (!credentials.username.trim() || !credentials.password.trim()) {
    const emptyUser = !credentials.username.trim()
    error.value = emptyUser ? '아이디를 입력해 주세요.' : '비밀번호를 입력해 주세요.'
    const field = emptyUser ? username : password
    field.value?.focus()
    return
  }
  loading.value = true
  try {
    await authAPI.login({ ...credentials, username: credentials.username.trim() })
    await router.replace('/admin/dashboard')
  } catch (err) {
    const status = (err as { response?: { status?: number } }).response?.status
    error.value =
      status === 429
        ? '로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.'
        : status && status < 500
          ? '아이디와 비밀번호를 확인해 주세요.'
          : '로그인 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="admin-login">
    <div class="login-scene" aria-hidden="true">
      <div>
        <p>DF KOREA LIGHTING</p>
        <strong>빛으로 공간을<br />설계합니다<span>.</span></strong>
      </div>
    </div>
    <div class="login-space">
      <RouterLink to="/" class="return-link"><ArrowLeft :size="17" />홈페이지로</RouterLink>
      <form @submit.prevent="login" :aria-busy="checkingSession || loading" novalidate>
        <img src="/branding/df-korea-logo-clear.webp" alt="디에프코리아" width="517" height="338" />
        <h1>관리자 로그인</h1>
        <label for="username">아이디</label>
        <input
          ref="username"
          id="username"
          v-model="credentials.username"
          type="text"
          name="username"
          placeholder="아이디 입력"
          required
          autocomplete="username"
          autocapitalize="none"
          :spellcheck="false"
          :disabled="loading"
          @input="error = ''"
        />
        <label for="password">비밀번호</label>
        <div class="password">
          <input
            ref="password"
            id="password"
            v-model="credentials.password"
            :type="visible ? 'text' : 'password'"
            name="password"
            placeholder="비밀번호 입력"
            required
            autocomplete="current-password"
            :disabled="loading"
            @input="error = ''"
          />
          <button
            type="button"
            :aria-label="visible ? '비밀번호 숨기기' : '비밀번호 보기'"
            @click="visible = !visible"
          >
            <component :is="visible ? EyeOff : Eye" :size="19" />
          </button>
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
        <button type="submit" class="adm-button is-primary" :disabled="checkingSession || loading">
          <LoaderCircle v-if="checkingSession || loading" class="animate-spin" :size="19" />
          {{ checkingSession ? '로그인 상태 확인 중…' : loading ? '로그인 중…' : '로그인' }}
        </button>
        <p class="session-time">보안을 위해 로그인 후 1시간이 지나면 다시 인증해야 합니다.</p>
      </form>
    </div>
  </div>
</template>
<style scoped>
.admin-login {
  display: grid;
  min-height: 100svh;
  background: #fff;
  grid-template-columns: 1fr 1fr;
}
.login-scene {
  position: relative;
  display: flex;
  align-items: end;
  color: white;
  padding: clamp(36px, 5vw, 110px);
  background:
    linear-gradient(0deg, #050f24ed, transparent 65%),
    url('/videos/light-space.jpg') 73% center/cover #071429;
}
.login-scene p {
  font-size: 12px;
  letter-spacing: 0.22em;
  font-weight: 600;
  margin-bottom: 22px;
}
.login-scene strong {
  font-size: clamp(44px, 4vw, 76px);
  font-weight: 650;
  line-height: 1.18;
  letter-spacing: -0.058em;
}
.login-scene span {
  color: #68aaff;
}
.login-space {
  display: grid;
  position: relative;
  place-items: center;
  padding: 84px 40px;
}
.return-link {
  display: flex;
  align-items: center;
  gap: 7px;
  position: absolute;
  top: 24px;
  right: 36px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 500;
  color: var(--adm-muted);
}
form {
  width: min(100%, 386px);
  min-width: 0;
}
form img {
  width: 100px;
  margin-left: -9px;
  margin-bottom: 22px;
}
h1 {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.05em;
  margin-bottom: 36px;
}
label {
  display: block;
  margin: 20px 0 8px;
  font-size: 14px;
  font-weight: 600;
}
input {
  width: 100%;
  height: 52px;
  border: 1px solid #ced7e4;
  border-radius: 9px;
  padding: 0 15px;
  font-size: 16px;
  background: white;
}
input:focus {
  outline: none !important;
  border-color: var(--adm-blue);
  box-shadow: 0 0 0 3px #234ed51c;
}
input::placeholder {
  color: #79869b;
}
.password {
  position: relative;
}
.password input {
  padding-right: 52px;
}
.password button {
  position: absolute;
  inset: 4px 4px 4px auto;
  display: grid;
  place-items: center;
  color: var(--adm-muted);
  border-radius: 6px;
}
button[type='submit'] {
  width: 100%;
  margin-top: 28px;
  height: 52px;
  font-size: 16px;
}
[role='alert'] {
  color: #b42736;
  font-size: 14px;
  margin-top: 14px;
}
.session-time {
  font-size: 13px;
  color: var(--adm-muted);
  margin-top: 18px;
  text-align: center;
  word-break: keep-all;
}
@media (max-width: 820px) {
  .admin-login {
    grid-template-columns: minmax(0, 1fr);
  }
  .login-scene {
    display: none;
  }
  .login-space {
    padding: 72px 24px;
  }
  .return-link {
    right: 24px;
    top: 14px;
  }
  h1 {
    font-size: 28px;
    margin-bottom: 26px;
  }
}
</style>
