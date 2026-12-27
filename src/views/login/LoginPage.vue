<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { User, Lock, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { userLoginService, userRegisterService } from '@/api/user'
import { useUserStore } from '@/stores'

const router = useRouter()
const route = useRoute()
const demo = import.meta.env.DEV && import.meta.env.MODE === 'demo'
const userStore = useUserStore()
const form = ref()
const usernameInput = ref()
const passwordInput = ref()
const isRegister = ref(false)
const submitting = ref(false)
const helpOpen = ref(false)

// 只记住用户名，不保存密码。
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
    ElMessage.warning('浏览器未允许保存用户名')
  }
}

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    {
      pattern: /^\S{5,10}$/,
      message: '用户名需为 5–10 个字符，不能含空格',
      trigger: 'blur'
    }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    {
      pattern: /^\S{6,15}$/,
      message: '密码需为 6–15 个字符，不能含空格',
      trigger: 'blur'
    }
  ],
  repassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== formModel.password)
          callback(new Error('两次输入的密码不一致'))
        else callback()
      },
      trigger: 'blur'
    }
  ]
}

// 切换表单时清空密码和校验提示。注册成功后保留用户名。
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

async function submit() {
  if (submitting.value) return
  submitting.value = true
  try {
    const valid = await form.value.validate().catch(() => false)
    if (!valid) return

    // 接口错误由请求工具统一提示。
    const service = isRegister.value ? userRegisterService : userLoginService
    const response = await service(formModel).catch(() => null)
    if (!response) return

    if (isRegister.value) {
      ElMessage.success('注册成功，请登录')
      submitting.value = false
      await switchMode(false, formModel.username)
      return
    }

    const { token } = response.data
    if (typeof token !== 'string' || !token.trim()) {
      ElMessage.error('登录未成功，请重新登录')
      return
    }
    rememberUsername()
    userStore.setToken(token)
    formModel.password = ''
    const { redirect } = route.query
    const internal =
      typeof redirect === 'string' && /^\/(article|user)\//.test(redirect)
    await router.replace(internal ? redirect : '/article/manage')
    ElMessage.success('登录成功')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main lang="zh-CN">
    <el-row class="login-page">
      <el-col :xs="24" :sm="12" class="bg" role="img" aria-label="大事件" />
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
            {{ demo ? '文章管理演示' : isRegister ? '注册' : '登录' }}
          </h1>
          <el-form-item prop="username">
            <el-input
              ref="usernameInput"
              v-model.trim="formModel.username"
              :prefix-icon="User"
              name="username"
              autocomplete="username"
              placeholder="请输入用户名"
              aria-label="用户名"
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
              placeholder="请输入密码"
              aria-label="密码"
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
              placeholder="请再次输入密码"
              aria-label="确认密码"
              show-password
            />
          </el-form-item>
          <div v-else-if="!demo" class="options">
            <el-checkbox v-model="remember" title="只记住用户名"
              >记住我</el-checkbox
            >
            <button
              type="button"
              class="text-link"
              :disabled="submitting"
              @click="helpOpen = true"
            >
              忘记密码？
            </button>
          </div>
          <el-button
            class="submit"
            type="primary"
            native-type="submit"
            :loading="submitting"
          >
            {{ isRegister ? '注册' : '登录' }}
          </el-button>
          <div v-if="!demo" class="switch-row">
            <button
              type="button"
              class="text-link"
              :disabled="submitting"
              @click="switchMode(!isRegister)"
            >
              <template v-if="isRegister"
                ><el-icon><ArrowLeft /></el-icon>返回登录</template
              >
              <template v-else
                >注册<el-icon><ArrowRight /></el-icon
              ></template>
            </button>
          </div>
          <p v-if="demo" class="notice">
            演示账号已填好。点击登录即可体验，重启演示服务器后会恢复示例文章。
          </p>
          <p v-else class="notice">
            表单将提交至黑马课程接口，请勿使用真实密码。
          </p>
        </el-form>
      </el-col>
    </el-row>
    <el-dialog
      v-model="helpOpen"
      title="忘记密码？"
      width="min(380px, 90vw)"
      align-center
    >
      课程演示暂不支持找回密码。你可以换一个用户名，注册新的练习账号。
      <template #footer>
        <el-button @click="helpOpen = false">返回登录</el-button>
        <el-button type="primary" @click="switchMode(true)">去注册</el-button>
      </template>
    </el-dialog>
  </main>
</template>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  background: #fff;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  color: #202634;
}

.bg {
  background: url('@/assets/logo2.png') 60% center / 240px auto no-repeat,
    url('@/assets/login_bg.jpg') center / cover no-repeat;
  border-radius: 0 20px 20px 0;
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
    width: 100%;
    height: 44px;
    font-size: 16px;
    letter-spacing: 0.3em;
    text-indent: 0.3em;
    border-radius: 6px;
  }
}

.options,
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.options {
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
  color: #287fd4;
  font: inherit;
  font-size: 14px;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 6px 0;
  &:hover {
    color: #165fa8;
  }
  &:disabled {
    cursor: wait;
  }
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
    height: clamp(116px, 27vh, 230px);
    border-radius: 0 0 20px 20px;
    background-position: center;
    background-size: 165px auto, cover;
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
