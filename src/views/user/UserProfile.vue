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

// 编辑时只改表单副本，保存成功后再刷新顶部的昵称。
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
    { required: true, message: '请输入用户昵称', trigger: 'blur' },
    {
      pattern: /^\S{1,10}$/,
      message: '昵称限 1–10 个字符，不能含空格',
      trigger: 'blur'
    }
  ],
  email: [
    { required: true, message: '请输入用户邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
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
    ElMessage.success('基本资料已更新')
    await userStore.getUser().catch(() => {})
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageContainer title="基本资料">
    <el-form
      ref="form"
      class="profile-form"
      label-width="88px"
      :model="fields"
      :rules="rules"
      :disabled="saving || userStore.user?.id == null"
      @submit.prevent="save"
    >
      <el-form-item label="登录名称">
        <el-input
          disabled
          :model-value="userStore.user?.username"
          name="username"
        />
      </el-form-item>
      <el-form-item label="用户昵称" prop="nickname">
        <el-input
          v-model.trim="fields.nickname"
          name="nickname"
          autocomplete="nickname"
          placeholder="请输入用户昵称"
        />
      </el-form-item>
      <el-form-item label="用户邮箱" prop="email">
        <el-input
          v-model.trim="fields.email"
          name="email"
          inputmode="email"
          autocomplete="email"
          placeholder="请输入用户邮箱"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="saving">
          提交修改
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
@media (max-width: 540px) {
  .el-form-item {
    display: block;
  }
  .profile-form :deep(.el-form-item__label) {
    justify-content: flex-start;
  }
  .profile-form :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }
}
</style>
