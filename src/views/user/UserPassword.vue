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
  message: 'Use 6–15 characters with no spaces.',
  trigger: 'blur'
}
const rules = {
  old_pwd: [
    {
      required: true,
      message: 'Enter your current password.',
      trigger: 'blur'
    },
    passwordRule
  ],
  new_pwd: [
    { required: true, message: 'Enter a new password.', trigger: 'blur' },
    passwordRule,
    {
      validator: (rule, value, done) => {
        if (value === fields.old_pwd)
          done(new Error('Choose a different password.'))
        else done()
      },
      trigger: 'blur'
    }
  ],
  re_pwd: [
    { required: true, message: 'Confirm your new password.', trigger: 'blur' },
    {
      validator: (rule, value, done) => {
        if (value !== fields.new_pwd) done(new Error('Passwords do not match.'))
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
  <PageContainer title="Change password">
    <el-form
      ref="form"
      class="password-form"
      label-position="top"
      require-asterisk-position="right"
      :model="fields"
      :rules="rules"
      :disabled="saving"
      @submit.prevent="save"
    >
      <el-form-item label="Current password" prop="old_pwd">
        <el-input
          v-model="fields.old_pwd"
          type="password"
          name="old_pwd"
          autocomplete="current-password"
          placeholder="Enter your current password"
          show-password
        />
      </el-form-item>
      <el-form-item label="New password" prop="new_pwd">
        <el-input
          v-model="fields.new_pwd"
          type="password"
          name="new_pwd"
          autocomplete="new-password"
          placeholder="6–15 characters, no spaces"
          show-password
        />
      </el-form-item>
      <el-form-item label="Confirm new password" prop="re_pwd">
        <el-input
          v-model="fields.re_pwd"
          type="password"
          name="re_pwd"
          autocomplete="new-password"
          placeholder="Repeat your new password"
          show-password
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="saving">
          Change password
        </el-button>
        <el-button @click="form.resetFields()">Reset</el-button>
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
</style>
