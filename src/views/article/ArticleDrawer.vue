<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getArticleCover,
  getArticleService,
  saveArticleService
} from '@/api/article'
import RichTextEditor from '@/components/RichTextEditor.vue'

const props = defineProps({
  article: { type: Object, required: true },
  channels: { type: Array, required: true }
})
const emit = defineEmits(['saved', 'closed'])
const visible = ref(true)
const form = ref()
const loading = ref(!!props.article.id)
const failed = ref(false)
const checkingCover = ref(false)
const saving = ref('')
const preview = ref('')
const fields = reactive({
  id: props.article.id,
  title: '',
  cate_id: props.article.cate_id || undefined,
  cover_img: null,
  content: ''
})
const rules = {
  title: [
    {
      required: true,
      whitespace: true,
      message: '请输入文章标题',
      trigger: 'blur'
    }
  ],
  cate_id: [{ required: true, message: '请选择文章分类', trigger: 'change' }],
  cover_img: [{ required: true, message: '请上传文章封面', trigger: 'change' }],
  content: [{ required: true, message: '请输入文章内容', trigger: 'change' }]
}

let disposed = false
onBeforeUnmount(() => {
  disposed = true
  if (preview.value) URL.revokeObjectURL(preview.value)
})

async function setCover(file) {
  if (disposed || checkingCover.value) return
  if (
    !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
  ) {
    return ElMessage.warning('请选择 JPG、PNG、WebP 或 GIF 图片')
  }
  if (file.size > 5 * 1024 * 1024) return ElMessage.warning('图片不能超过 5 MB')
  checkingCover.value = true
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    if (disposed) return
    if (preview.value) URL.revokeObjectURL(preview.value)
    preview.value = url
    fields.cover_img = file
    form.value?.clearValidate('cover_img')
  } catch {
    ElMessage.warning('图片无法打开，请换一张')
  } finally {
    if (preview.value !== url) URL.revokeObjectURL(url)
    checkingCover.value = false
  }
}

async function loadArticle() {
  if (!fields.id) return
  loading.value = true
  failed.value = false
  try {
    const { data } = await getArticleService(fields.id)
    const article = data.data
    fields.title = article.title
    fields.cate_id = Number(article.cate_id)
    fields.content = article.content || ''
    if (article.cover_img) {
      try {
        await setCover(await getArticleCover(article.cover_img))
      } catch {
        ElMessage.warning('原封面加载失败，请重新选择封面')
      }
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(loadArticle)

async function save(state) {
  if (saving.value || checkingCover.value) return
  saving.value = state
  try {
    const valid = await form.value.validate().catch(() => false)
    if (!valid) return
    await saveArticleService(fields, state)
    ElMessage.success(state === '草稿' ? '草稿已保存' : '文章已发布')
    visible.value = false
    emit('saved', !!fields.id)
  } catch {
    // 请求工具负责提示错误，保留未保存的内容。
  } finally {
    saving.value = ''
  }
}
</script>

<template>
  <el-drawer
    v-model="visible"
    class="article-drawer"
    :title="fields.id ? '编辑文章' : '发布文章'"
    size="min(760px, 100%)"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="emit('closed')"
  >
    <el-skeleton v-if="loading" :rows="7" animated />
    <el-empty v-else-if="failed" description="文章加载失败">
      <el-button @click="loadArticle">重新加载</el-button>
    </el-empty>
    <el-form
      v-else
      ref="form"
      :model="fields"
      :rules="rules"
      :disabled="!!saving"
      label-position="top"
      scroll-to-error
      @submit.prevent
    >
      <el-form-item label="文章标题" prop="title">
        <el-input v-model="fields.title" placeholder="请输入文章标题" />
      </el-form-item>
      <el-form-item label="文章分类" prop="cate_id">
        <el-select
          v-model="fields.cate_id"
          placeholder="请选择"
          aria-label="文章分类"
        >
          <el-option
            v-for="channel in channels"
            :key="channel.id"
            :value="Number(channel.id)"
            :label="channel.cate_name"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="文章封面" prop="cover_img">
        <el-upload
          class="cover-upload"
          action="#"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="checkingCover || !!saving"
          accept="image/jpeg,image/png,image/webp,image/gif"
          :on-change="(file) => setCover(file.raw)"
        >
          <img v-if="preview" :src="preview" alt="文章封面" />
          <span v-else
            ><el-icon><Plus /></el-icon>上传封面</span
          >
          <template #tip>
            <div class="el-upload__tip">
              {{
                preview
                  ? '点击图片更换封面'
                  : '支持 JPG、PNG、WebP 和 GIF，最大 5 MB'
              }}
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="文章内容" prop="content">
        <RichTextEditor
          v-model="fields.content"
          :disabled="!!saving"
          @update:model-value="form.clearValidate('content')"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button :disabled="!!saving" @click="visible = false">取消</el-button>
      <template v-if="!loading && !failed">
        <el-button
          :disabled="checkingCover || !!saving"
          :loading="saving === '草稿'"
          @click="save('草稿')"
          >存为草稿</el-button
        >
        <el-button
          type="primary"
          :disabled="checkingCover || !!saving"
          :loading="saving === '已发布'"
          @click="save('已发布')"
          >发布</el-button
        >
      </template>
    </template>
  </el-drawer>
</template>

<style scoped>
.el-select {
  width: 100%;
}
.cover-upload {
  line-height: 1.4;
}
.cover-upload :deep(.el-upload) {
  height: 116px;
  width: 206px;
  border-radius: 6px;
  border: 1px dashed var(--el-border-color);
  overflow: hidden;
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-regular);
}
.cover-upload :deep(.el-upload:hover) {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}
.cover-upload span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.cover-upload img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
:global(.article-drawer .el-drawer__header) {
  margin: 0;
  padding: 18px 22px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-primary);
}
:global(.article-drawer .el-drawer__footer) {
  padding: 14px 18px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
