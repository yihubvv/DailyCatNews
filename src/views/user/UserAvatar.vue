<script setup>
import PageContainer from '@/components/PageContainer.vue'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture, Upload } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores'
import { userUpdateAvatarService } from '@/api/user'
import fallback from '@/assets/default.png'

const userStore = useUserStore()
const picker = ref()
const preview = ref('')
const loading = ref(false)
const saving = ref(false)

async function selectImage(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    return ElMessage.warning('Choose a JPG, PNG, or WebP image.')
  }
  if (file.size > 5 * 1024 * 1024) {
    return ElMessage.warning('Choose an image up to 5 MB.')
  }
  loading.value = true
  const url = URL.createObjectURL(file)
  try {
    // Crop the center to a square and resize it. Upload the exact preview.
    const image = new Image()
    image.src = url
    await image.decode()
    const side = Math.min(image.naturalWidth, image.naturalHeight)
    const x = (image.naturalWidth - side) / 2
    const y = (image.naturalHeight - side) / 2
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 240
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 240, 240)
    ctx.drawImage(image, x, y, side, side, 0, 0, 240, 240)
    preview.value = canvas.toDataURL('image/jpeg', 0.88)
  } catch {
    ElMessage.error('Could not read this image. Choose another one.')
  } finally {
    URL.revokeObjectURL(url)
    loading.value = false
  }
}

async function save() {
  if (loading.value || saving.value || !preview.value) return
  saving.value = true
  try {
    const session = userStore.token
    const result = await userUpdateAvatarService(preview.value).catch(
      () => null
    )
    if (!result || session !== userStore.token) return
    ElMessage.success('Avatar updated.')
    await userStore.getUser().catch(() => {})
    preview.value = ''
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageContainer title="Change avatar">
    <div class="avatar-editor">
      <el-image
        class="avatar"
        fit="cover"
        :alt="preview ? 'New avatar preview' : 'Current avatar'"
        :src="preview || userStore.user?.user_pic || fallback"
      >
        <template #error><img :src="fallback" alt="Default avatar" /></template>
      </el-image>
      <p>JPG, PNG, or WebP up to 5 MB.</p>
      <input
        ref="picker"
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        @change="selectImage"
      />
      <div class="actions">
        <el-button
          :icon="Picture"
          :loading="loading"
          :disabled="saving"
          @click="picker.click()"
        >
          Choose image
        </el-button>
        <el-button
          type="primary"
          :icon="Upload"
          :disabled="!preview || loading"
          :loading="saving"
          @click="save"
        >
          Upload avatar
        </el-button>
      </div>
    </div>
  </PageContainer>
</template>

<style scoped>
.avatar-editor {
  max-width: 350px;
  text-align: center;
}
.avatar {
  display: block;
  width: min(200px, 100%);
  aspect-ratio: 1;
  margin: 0 auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 50%;
  background: var(--el-fill-color-light);
}
.avatar img {
  width: 100%;
}
p {
  margin: 18px 0;
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.6;
}
.actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: 10px;
}
.actions .el-button {
  margin: 0;
}
</style>
