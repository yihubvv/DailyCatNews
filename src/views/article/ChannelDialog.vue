<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { addChannelService, editChannelService } from '@/api/article'

const emit = defineEmits(['success'])
const visible = ref(false)
const saving = ref(false)
const form = ref()
const fields = reactive({ id: null, cate_name: '', cate_alias: '' })
const rules = {
  cate_name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    {
      pattern: /^\S{1,10}$/,
      message: '请输入 1–10 个字符，不能有空格',
      trigger: 'blur'
    }
  ],
  cate_alias: [
    { required: true, message: '请输入分类别名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9]{1,15}$/,
      message: '请输入 1–15 个字母或数字',
      trigger: 'blur'
    }
  ]
}

function open(channel = {}) {
  fields.id = channel.id ?? null
  fields.cate_name = channel.cate_name ?? ''
  fields.cate_alias = channel.cate_alias ?? ''
  visible.value = true
}
defineExpose({ open })

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    const valid = await form.value.validate().catch(() => false)
    if (!valid) return
    const editing = fields.id !== null
    if (editing) await editChannelService(fields)
    else await addChannelService(fields)
    visible.value = false
    ElMessage.success(editing ? '编辑分类成功' : '添加分类成功')
    emit('success')
  } catch {
    // 请求失败时，拦截器会显示错误。保留输入，方便修改后重试。
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="fields.id === null ? '添加分类' : '编辑分类'"
    width="min(440px, 92vw)"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    :show-close="!saving"
    :close-on-press-escape="!saving"
  >
    <el-form
      id="channel-form"
      ref="form"
      :model="fields"
      :rules="rules"
      label-width="88px"
      @submit.prevent="save"
    >
      <el-form-item label="分类名称" prop="cate_name">
        <el-input
          v-model.trim="fields.cate_name"
          placeholder="请输入分类名称"
          :disabled="saving"
        />
      </el-form-item>
      <el-form-item label="分类别名" prop="cate_alias">
        <el-input
          v-model.trim="fields.cate_alias"
          placeholder="例如 news"
          :disabled="saving"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        native-type="submit"
        form="channel-form"
        :loading="saving"
      >
        确认
      </el-button>
    </template>
  </el-dialog>
</template>
