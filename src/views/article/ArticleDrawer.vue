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
import { ARTICLE_PUBLISHED, ARTICLE_DRAFT } from '@/utils/articleState'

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
      message: 'Enter a title.',
      trigger: 'blur'
    }
  ],
  cate_id: [
    { required: true, message: 'Choose a category.', trigger: 'change' }
  ],
  cover_img: [
    { required: true, message: 'Upload a cover image.', trigger: 'change' }
  ],
  content: [
    { required: true, message: 'Write your article.', trigger: 'change' }
  ]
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
    return ElMessage.warning('Choose a JPG, PNG, WebP or GIF image.')
  }
  if (file.size > 5 * 1024 * 1024)
    return ElMessage.warning('Choose an image up to 5 MB.')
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
    ElMessage.warning('This image could not be opened. Try another one.')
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
        ElMessage.warning(
          'The cover image could not be loaded. Choose a new one.'
        )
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
    ElMessage.success(
      state === ARTICLE_DRAFT ? 'Draft saved.' : 'Article published.'
    )
    visible.value = false
    emit('saved', !!fields.id)
  } catch {
    // The request handler shows the error. Keep the unsaved article open.
  } finally {
    saving.value = ''
  }
}
</script>

<template>
  <el-drawer
    v-model="visible"
    class="article-drawer"
    :title="fields.id ? 'Edit article' : 'New article'"
    size="min(760px, 100%)"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="emit('closed')"
  >
    <el-skeleton
      v-if="loading"
      :rows="7"
      animated
      role="status"
      aria-label="Loading article"
    />
    <el-empty v-else-if="failed" description="Could not load the article.">
      <el-button @click="loadArticle">Try again</el-button>
    </el-empty>
    <el-form
      v-else
      ref="form"
      :model="fields"
      :rules="rules"
      :disabled="!!saving"
      label-position="top"
      require-asterisk-position="right"
      scroll-to-error
      @submit.prevent
    >
      <el-form-item label="Title" prop="title">
        <el-input v-model="fields.title" placeholder="Enter a title" />
      </el-form-item>
      <el-form-item label="Category" prop="cate_id">
        <el-select
          v-model="fields.cate_id"
          placeholder="Choose a category"
          aria-label="Category"
        >
          <el-option
            v-for="channel in channels"
            :key="channel.id"
            :value="Number(channel.id)"
            :label="channel.cate_name"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Cover image" prop="cover_img">
        <el-upload
          class="cover-upload"
          action="#"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="checkingCover || !!saving"
          accept="image/jpeg,image/png,image/webp,image/gif"
          :on-change="(file) => setCover(file.raw)"
        >
          <img v-if="preview" :src="preview" alt="Change cover image" />
          <span v-else
            ><el-icon><Plus /></el-icon>Upload image</span
          >
          <template #tip>
            <div class="el-upload__tip">
              {{
                preview
                  ? 'Select the image to replace it.'
                  : 'JPG, PNG, WebP or GIF up to 5 MB.'
              }}
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="Article content" prop="content">
        <RichTextEditor
          v-model="fields.content"
          :disabled="!!saving"
          @update:model-value="form.clearValidate('content')"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button :disabled="!!saving" @click="visible = false"
        >Cancel</el-button
      >
      <template v-if="!loading && !failed">
        <el-button
          :disabled="checkingCover || !!saving"
          :loading="saving === ARTICLE_DRAFT"
          @click="save(ARTICLE_DRAFT)"
        >
          Save draft
        </el-button>
        <el-button
          type="primary"
          :disabled="checkingCover || !!saving"
          :loading="saving === ARTICLE_PUBLISHED"
          @click="save(ARTICLE_PUBLISHED)"
        >
          Publish
        </el-button>
      </template>
    </template>
  </el-drawer>
</template>

<style scoped>
.el-select {
  width: 100%;
}
.cover-upload {
  max-width: 100%;
  line-height: 1.4;
}
.cover-upload :deep(.el-upload) {
  height: 116px;
  width: 206px;
  max-width: 100%;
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
  padding: 18px var(--el-drawer-padding-primary);
  border-bottom: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-primary);
}
:global(.article-drawer .el-drawer__footer) {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px var(--el-drawer-padding-primary);
  border-top: 1px solid var(--el-border-color-lighter);
}
:global(.article-drawer .el-drawer__footer .el-button + .el-button) {
  margin-left: 0;
}
@media (max-width: 420px) {
  :global(.article-drawer.el-drawer) {
    --el-drawer-padding-primary: 14px;
  }
  :global(.article-drawer .el-drawer__footer .el-button) {
    padding-inline: 10px;
  }
}
</style>
