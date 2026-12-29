<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  User,
  Lock,
  ArrowLeft,
  ArrowRight,
  VideoPause,
  VideoPlay
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { userLoginService, userRegisterService } from '@/api/user'
import { useUserStore } from '@/stores'

const router = useRouter()
const route = useRoute()
const demo = import.meta.env.DEV && import.meta.env.MODE === 'demo'
const userStore = useUserStore()
const loginPage = ref()
const form = ref()
const usernameInput = ref()
const passwordInput = ref()
const isRegister = ref(false)
const submitting = ref(false)
const helpOpen = ref(false)
const paused = ref(false)

// Remember only the username. Never save the password.
const usernameKey = 'dailycatnews.remembered-user'
function getRememberedName() {
  try {
    return localStorage.getItem(usernameKey) || ''
  } catch {
    return ''
  }
}

const savedName = getRememberedName()
const remember = ref(Boolean(savedName))
const formModel = reactive({
  username: demo ? 'catdemo' : savedName,
  password: demo ? 'demo123' : '',
  repassword: ''
})

function rememberUsername() {
  try {
    if (remember.value) localStorage.setItem(usernameKey, formModel.username)
    else localStorage.removeItem(usernameKey)
  } catch {
    ElMessage.warning('Your browser could not save your username preference.')
  }
}

const rules = {
  username: [
    { required: true, message: 'Enter your username.', trigger: 'blur' },
    {
      pattern: /^\S{5,10}$/,
      message: 'Use 5–10 characters with no spaces.',
      trigger: 'blur'
    }
  ],
  password: [
    { required: true, message: 'Enter your password.', trigger: 'blur' },
    {
      pattern: /^\S{6,15}$/,
      message: 'Use 6–15 characters with no spaces.',
      trigger: 'blur'
    }
  ],
  repassword: [
    { required: true, message: 'Confirm your password.', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== formModel.password)
          callback(new Error('Passwords do not match.'))
        else callback()
      },
      trigger: 'blur'
    }
  ]
}

// Reset passwords and validation on each switch. Keep the new username after registration.
async function switchMode(register, registeredName = '') {
  helpOpen.value = false
  isRegister.value = register
  formModel.username = registeredName || (register ? '' : savedName)
  formModel.password = ''
  formModel.repassword = ''
  await nextTick()
  if (formModel.username) passwordInput.value?.focus()
  else usernameInput.value?.focus()
}

// The course API can return messages in Chinese. Use English for both forms.
function authErrorMessage(error) {
  const code = error?.response?.status ?? error?.code
  if (code === 429) return 'Too many attempts. Please try again later.'
  if ((error?.isAxiosError && !error.response) || code >= 500)
    return 'Could not reach the server. Please try again later.'
  if (isRegister.value)
    return 'Could not create your account. Try a different username.'
  if (demo) return 'Use catdemo and demo123 to log in to the demo.'
  return 'Check your username and password and try again.'
}

async function openDashboard(destination) {
  let panels = []
  // Wait until Vue Router has loaded the destination, but keep login on screen.
  const removeGuard = router.beforeResolve(async (to, from) => {
    if (from.name !== 'login' || to.name === 'login' || !loginPage.value) return
    removeGuard()

    // Reverse only the panels, never the looping wallpaper or the submit spinner.
    panels = Array.from(loginPage.value.querySelectorAll('.bg, .form-pane'))
      .flatMap((panel) => panel.getAnimations?.() ?? [])
      .filter((animation) => animation.effect.getTiming().iterations === 1)
    for (const animation of panels) animation.reverse()
    await Promise.allSettled(panels.map((animation) => animation.finished))
  })

  try {
    const failure = await router.replace(destination)
    if (!failure) ElMessage.success('You’re logged in.')
  } catch {
    ElMessage.error('Could not open the dashboard. Please try again.')
  } finally {
    removeGuard()
    if (route.name === 'login') {
      for (const animation of panels) animation.reverse()
    }
  }
}

async function submit() {
  if (submitting.value) return
  submitting.value = true
  try {
    const valid = await form.value.validate().catch(() => false)
    if (!valid) return

    const service = isRegister.value ? userRegisterService : userLoginService
    const response = await service(formModel).catch((error) => {
      ElMessage.error(authErrorMessage(error))
    })
    if (!response) return

    if (isRegister.value) {
      ElMessage.success('Account created. You can now log in.')
      submitting.value = false
      await switchMode(false, formModel.username)
      return
    }

    const { token } = response.data
    if (typeof token !== 'string' || !token.trim()) {
      ElMessage.error('Could not log in. Please try again.')
      return
    }
    rememberUsername()
    userStore.setToken(token)
    formModel.password = ''
    const { redirect } = route.query
    const internal =
      typeof redirect === 'string' && /^\/(article|user)\//.test(redirect)
    await openDashboard(internal ? redirect : '/article/manage')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main ref="loginPage" lang="en">
    <el-row class="login-page">
      <el-col :xs="24" :sm="12" class="bg" :class="{ paused }">
        <img
          class="login-logo"
          src="@/assets/dailycatnews-logo.png"
          alt="DailyCatNews"
        />
        <button
          class="motion-toggle"
          type="button"
          :aria-label="paused ? 'Resume background' : 'Pause background'"
          @click="paused = !paused"
        >
          <el-icon aria-hidden="true">
            <VideoPlay v-if="paused" />
            <VideoPause v-else />
          </el-icon>
        </button>
      </el-col>
      <el-col :xs="24" :sm="12" class="form-pane">
        <el-form
          :key="isRegister"
          ref="form"
          :model="formModel"
          :rules="rules"
          :disabled="submitting"
          class="account-form"
          size="large"
          aria-labelledby="form-title"
          @submit.prevent="submit"
        >
          <h1 id="form-title">
            {{ demo ? 'Demo login' : isRegister ? 'Create account' : 'Log in' }}
          </h1>
          <el-form-item prop="username">
            <el-input
              ref="usernameInput"
              v-model.trim="formModel.username"
              :prefix-icon="User"
              name="username"
              autocomplete="username"
              placeholder="Username"
              aria-label="Username"
              clearable
            />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              ref="passwordInput"
              v-model="formModel.password"
              :prefix-icon="Lock"
              name="password"
              type="password"
              :autocomplete="isRegister ? 'new-password' : 'current-password'"
              placeholder="Password"
              aria-label="Password"
              show-password
            />
          </el-form-item>
          <el-form-item v-if="isRegister" prop="repassword">
            <el-input
              v-model="formModel.repassword"
              :prefix-icon="Lock"
              name="repassword"
              type="password"
              autocomplete="new-password"
              placeholder="Confirm password"
              aria-label="Confirm password"
              show-password
            />
          </el-form-item>
          <div v-else-if="!demo" class="options">
            <el-checkbox
              v-model="remember"
              title="Save only my username on this device"
            >
              Remember me
            </el-checkbox>
            <button
              type="button"
              class="text-link"
              :disabled="submitting"
              @click="helpOpen = true"
            >
              Forgot password?
            </button>
          </div>
          <el-button
            class="submit"
            type="primary"
            native-type="submit"
            :loading="submitting"
          >
            {{ isRegister ? 'Create account' : 'Log in' }}
          </el-button>
          <div v-if="!demo" class="switch-row">
            <button
              type="button"
              class="text-link"
              :disabled="submitting"
              @click="switchMode(!isRegister)"
            >
              <template v-if="isRegister">
                <el-icon><ArrowLeft /></el-icon>Back to login
              </template>
              <template v-else>
                Create an account<el-icon><ArrowRight /></el-icon>
              </template>
            </button>
          </div>
          <p v-if="demo" class="notice">
            The demo account is ready. Log in to try the editor. Restarting the
            demo server resets the sample articles.
          </p>
        </el-form>
      </el-col>
    </el-row>
    <el-dialog
      v-model="helpOpen"
      title="Forgot your password?"
      width="min(380px, 90vw)"
      align-center
    >
      Password resets are unavailable in this demo. You can create a new account
      with a different username.
      <template #footer>
        <el-button @click="helpOpen = false">Close</el-button>
        <el-button type="primary" @click="switchMode(true)"
          >Create account</el-button
        >
      </template>
    </el-dialog>
  </main>
</template>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  overflow: clip;
  background: #fff;
  font-family: system-ui, sans-serif;
  color: #202634;
}

@media (prefers-reduced-motion: no-preference) {
  // Retain the finished animations so login can replay them in reverse.
  .bg {
    animation: slide-in 1.1s cubic-bezier(0.3, 0.65, 0.25, 1) both;
  }

  .form-pane {
    animation: float-in 950ms cubic-bezier(0.3, 0.65, 0.25, 1) 180ms both;
  }
}

@keyframes slide-in {
  from {
    transform: var(--slide-from, translateX(-100%));
  }
}

@keyframes float-in {
  from {
    transform: translateY(clamp(56px, 14vh, 140px));
    opacity: 0;
  }
}

.bg {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #9ba4b6;
  border-radius: 0 20px 20px 0;

  &::before {
    content: '';
    position: absolute;
    z-index: -2;
    top: 0;
    left: 0;
    height: 100%;
    min-width: 200%;
    // Two 1152px tiles. Keep the source image's dark bands outside the panel.
    aspect-ratio: 2304 / 1680;
    background: url('@/assets/login-cats.png') left 46.7% / 50% auto round
      no-repeat;
    animation: scroll-cats 48s linear infinite;
  }

  &.paused::before {
    animation-play-state: paused;
  }

  &::after {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0;
    border-radius: inherit;
    background: rgba(255, 255, 255, 0.2);
    -webkit-backdrop-filter: blur(1.5px);
    backdrop-filter: blur(1.5px);
  }
}

@keyframes scroll-cats {
  to {
    transform: translateX(-50%);
  }
}

.motion-toggle {
  position: absolute;
  bottom: 12px;
  left: 12px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  color: #18233d;
  background: rgba(255, 255, 255, 0.8);
  font-size: 23px;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: white;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bg::before {
    animation: none;
  }

  .motion-toggle {
    display: none;
  }
}

.login-logo {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(74%, 500px);
  max-height: 74%;
  object-fit: contain;
  filter: drop-shadow(0 5px 10px rgba(29, 38, 63, 0.24));
}

.form-pane {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 28px;
}

.account-form {
  width: clamp(300px, 25vw, 420px);
  max-width: 100%;

  h1 {
    font-size: 30px;
    line-height: 1.4;
    margin: 0 0 32px;
    font-weight: 600;
  }

  .el-form-item {
    margin-bottom: 24px;
  }

  :deep(.el-input__wrapper) {
    min-height: 44px;
    border-radius: 6px;
  }

  :deep(.el-input__prefix-inner) {
    color: #8794a5;
  }

  .submit {
    --paw-size: 30px;
    --stripe-slice: 26%;
    --stripe-width: 26%;
    width: 100%;
    height: 44px;
    font-size: 16px;
  }
}

.options,
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.options {
  flex-wrap: wrap;
  gap: 0 8px;
  margin: -10px 0 16px;
}

.switch-row {
  justify-content: flex-end;
  margin-top: 12px;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font: inherit;
  font-size: 14px;
  padding: 6px 0;
}

.notice {
  color: #737e8f;
  font-size: 12px;
  line-height: 1.6;
  margin: 16px 0 0;
}

@media (max-width: 767px) {
  .login-page {
    align-content: flex-start;
  }

  .bg {
    --slide-from: translateY(-100%);
    height: clamp(116px, 27vh, 230px);
    border-radius: 0 0 20px 20px;

    &::before {
      animation-duration: 36s;
    }
  }

  .login-logo {
    width: auto;
    height: 37vw;
  }

  .form-pane {
    padding: 36px 24px;
  }

  .account-form {
    width: 380px;
    h1 {
      font-size: 26px;
      margin-bottom: 24px;
    }
  }
}
</style>
