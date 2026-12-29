<script setup>
import PageContainer from '@/components/PageContainer.vue'
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { userUpdateInfoService } from '@/api/user'

const userStore = useUserStore()
const form = ref()
const saving = ref(false)
const fields = reactive({ nickname: '', email: '' })

// Keep edits local so the header shows the new nickname only after a save.
watch(
  () => userStore.user,
  (user) => {
    fields.nickname = user?.nickname || ''
    fields.email = user?.email || ''
    form.value?.clearValidate()
  },
  { immediate: true }
)

const rules = {
  nickname: [
    { required: true, message: 'Enter your nickname.', trigger: 'blur' },
    {
      pattern: /^\S{1,10}$/,
      message: 'Use 1–10 characters with no spaces.',
      trigger: 'blur'
    }
  ],
  email: [
    { required: true, message: 'Enter your email address.', trigger: 'blur' },
    { type: 'email', message: 'Enter a valid email address.', trigger: 'blur' }
  ]
}

async function save() {
  const id = userStore.user?.id
  if (saving.value || id == null) return
  saving.value = true
  try {
    if (!(await form.value.validate().catch(() => false))) return
    const result = await userUpdateInfoService({ id, ...fields }).catch(
      () => null
    )
    if (!result || id !== userStore.user?.id) return
    ElMessage.success('Profile updated.')
    await userStore.getUser().catch(() => {})
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageContainer title="Profile">
    <el-form
      ref="form"
      class="profile-form"
      label-position="top"
      require-asterisk-position="right"
      :model="fields"
      :rules="rules"
      :disabled="saving || userStore.user?.id == null"
      @submit.prevent="save"
    >
      <el-form-item label="Username">
        <el-input
          disabled
          :model-value="userStore.user?.username"
          name="username"
        />
      </el-form-item>
      <el-form-item label="Nickname" prop="nickname">
        <el-input
          v-model.trim="fields.nickname"
          name="nickname"
          autocomplete="nickname"
          placeholder="1–10 characters, no spaces"
        />
      </el-form-item>
      <el-form-item label="Email address" prop="email">
        <el-input
          v-model.trim="fields.email"
          name="email"
          inputmode="email"
          autocomplete="email"
          placeholder="you@example.com"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="saving">
          Save changes
        </el-button>
      </el-form-item>
    </el-form>
  </PageContainer>
</template>

<style scoped>
.profile-form {
  max-width: 500px;
}
.el-form-item {
  margin-bottom: 24px;
}
</style>
