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
    { required: true, message: 'Enter a category name.', trigger: 'blur' },
    {
      pattern: /^\S{1,10}$/,
      message: 'Use 1–10 characters without spaces.',
      trigger: 'blur'
    }
  ],
  cate_alias: [
    { required: true, message: 'Enter a category alias.', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9]{1,15}$/,
      message: 'Use 1–15 letters or numbers.',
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
    ElMessage.success(editing ? 'Category updated.' : 'Category added.')
    emit('success')
  } catch {
    // The request interceptor reports the error. Keep the form open for a retry.
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="fields.id === null ? 'Add category' : 'Edit category'"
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
      label-position="top"
      require-asterisk-position="right"
      @submit.prevent="save"
    >
      <el-form-item label="Name" prop="cate_name">
        <el-input
          v-model.trim="fields.cate_name"
          placeholder="e.g. News"
          :disabled="saving"
        />
      </el-form-item>
      <el-form-item label="Alias" prop="cate_alias">
        <el-input
          v-model.trim="fields.cate_alias"
          placeholder="e.g. news"
          :disabled="saving"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">Cancel</el-button>
      <el-button
        type="primary"
        native-type="submit"
        form="channel-form"
        :loading="saving"
      >
        {{ fields.id === null ? 'Add category' : 'Save changes' }}
      </el-button>
    </template>
  </el-dialog>
</template>
