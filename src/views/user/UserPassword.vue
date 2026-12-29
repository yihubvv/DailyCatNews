<script setup>
import PageContainer from '@/components/PageContainer.vue'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { userUpdatePasswordService } from '@/api/user'

const router = useRouter()
const userStore = useUserStore()
const form = ref()
const saving = ref(false)
const fields = reactive({ old_pwd: '', new_pwd: '', re_pwd: '' })

const passwordRule = {
  pattern: /^\S{6,15}$/,
  message: '密码需为 6–15 个字符，不能含空格',
  trigger: 'blur'
}
const rules = {
  old_pwd: [
    { required: true, message: '请输入原密码', trigger: 'blur' },
    passwordRule
  ],
  new_pwd: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    passwordRule,
    {
      validator: (rule, value, done) => {
        if (value === fields.old_pwd) done(new Error('新密码不能与原密码相同'))
        else done()
      },
      trigger: 'blur'
    }
  ],
  re_pwd: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, done) => {
        if (value !== fields.new_pwd) done(new Error('两次输入的新密码不一致'))
        else done()
      },
      trigger: 'blur'
    }
  ]
}

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    if (!(await form.value.validate().catch(() => false))) return
    const session = userStore.token
    const result = await userUpdatePasswordService({ ...fields }).catch(
      () => null
    )
    if (!result || session !== userStore.token) return
    userStore.removeToken()
    await router.replace('/login')
    ElMessage.success('Password changed. Log in with your new password.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageContainer title="重置密码">
    <el-form
      ref="form"
      class="password-form"
      label-width="88px"
      :model="fields"
      :rules="rules"
      :disabled="saving"
      @submit.prevent="save"
    >
      <el-form-item label="原密码" prop="old_pwd">
        <el-input
          v-model="fields.old_pwd"
          type="password"
          name="old_pwd"
          autocomplete="current-password"
          placeholder="请输入原密码"
          show-password
        />
      </el-form-item>
      <el-form-item label="新密码" prop="new_pwd">
        <el-input
          v-model="fields.new_pwd"
          type="password"
          name="new_pwd"
          autocomplete="new-password"
          placeholder="6–15 个字符，不能含空格"
          show-password
        />
      </el-form-item>
      <el-form-item label="确认密码" prop="re_pwd">
        <el-input
          v-model="fields.re_pwd"
          type="password"
          name="re_pwd"
          autocomplete="new-password"
          placeholder="请再次输入新密码"
          show-password
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="saving">
          修改密码
        </el-button>
        <el-button @click="form.resetFields()">重置</el-button>
      </el-form-item>
    </el-form>
  </PageContainer>
</template>

<style scoped>
.password-form {
  max-width: 500px;
}
.el-form-item {
  margin-bottom: 24px;
}
@media (max-width: 540px) {
  .el-form-item {
    display: block;
  }
  .password-form :deep(.el-form-item__label) {
    justify-content: flex-start;
  }
  .password-form :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
}
</style>
