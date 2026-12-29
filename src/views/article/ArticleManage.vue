<script setup>
import { computed, defineAsyncComponent, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, View } from '@element-plus/icons-vue'
import { ARTICLE_PUBLISHED, ARTICLE_DRAFT } from '@/utils/articleState'
import PageContainer from '@/components/PageContainer.vue'
import ArticlePreview from './ArticlePreview.vue'
import ArticleTitle from './ArticleTitle.vue'
import {
  getArticleListService,
  getChannelListService,
  deleteArticleService
} from '@/api/article'

const ArticleDrawer = defineAsyncComponent(() => import('./ArticleDrawer.vue'))
const route = useRoute()
const router = useRouter()
const channels = ref(null)
const articles = ref([])
const activeArticle = ref(null)
const loading = ref(true)
const failed = ref(false)
const deleting = ref(false)
const total = ref(0)
const pageSizes = [3, 5, 10, 20]
const states = { [ARTICLE_PUBLISHED]: 'Published', [ARTICLE_DRAFT]: 'Draft' }

// Keep the list mounted so closing the reader preserves its scroll position.
const previewId = computed(() => {
  const id = Number(route.query.preview)
  return Number.isSafeInteger(id) && id > 0 ? id : undefined
})
const previewSummary = computed(() =>
  articles.value.find((article) => Number(article.id) === previewId.value)
)
const listPath = computed(
  () =>
    router.resolve({ query: { ...route.query, preview: undefined } }).fullPath
)

function previewArticle(id) {
  router.push({ query: { ...route.query, preview: id } })
}

function closePreview() {
  if (!previewId.value) return
  // Direct links may have no previous list entry in the browser history.
  if (window.history.state?.back === listPath.value) router.back()
  else router.replace(listPath.value)
}

// Keep changes in the form until Search updates the filters in the URL.
const filters = reactive({ category: undefined, state: undefined })
const category = computed(() => Number(route.query.cate_id) || undefined)
const state = computed(() =>
  Object.keys(states).includes(route.query.state)
    ? route.query.state
    : undefined
)
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const pageSize = computed(() =>
  pageSizes.includes(Number(route.query.size))
    ? Number(route.query.size)
    : pageSizes[0]
)

function changeQuery(changes) {
  const query = { ...route.query, page: undefined, ...changes }
  if (router.resolve({ query }).fullPath === route.fullPath)
    return loadArticles()
  return router.replace({ query })
}

function search() {
  changeQuery({
    cate_id: filters.category || undefined,
    state: filters.state || undefined
  })
}

function resetFilters() {
  filters.category = undefined
  filters.state = undefined
  search()
}

let latestRequest = 0
async function loadArticles() {
  const request = ++latestRequest
  loading.value = true
  failed.value = false
  try {
    const [list, groups] = await Promise.all([
      getArticleListService({
        pagenum: page.value,
        pagesize: pageSize.value,
        cate_id: category.value,
        state: state.value
      }),
      channels.value ? null : getChannelListService()
    ])
    if (request !== latestRequest) return
    if (groups) channels.value = groups.data.data || []
    articles.value = list.data.data || []
    total.value = Number(list.data.total ?? articles.value.length)
    // Go back a page if deletion leaves the last page empty.
    const last = Math.max(1, Math.ceil(total.value / pageSize.value))
    if (page.value > last) changeQuery({ page: last })
  } catch {
    if (request === latestRequest) failed.value = true
  } finally {
    if (request === latestRequest) loading.value = false
  }
}

watch(
  listPath,
  () => {
    filters.category = category.value
    filters.state = state.value
    loadArticles()
  },
  { immediate: true }
)

function startArticle() {
  if (!channels.value?.length) {
    ElMessage.info('Add a category before writing an article.')
    return router.push('/article/channel')
  }
  activeArticle.value = { cate_id: category.value }
}

function onSaved(editing) {
  if (editing) loadArticles()
  else resetFilters()
}

async function deleteArticle(row) {
  try {
    await ElMessageBox.confirm(
      `Delete the article “${row.title}”?`,
      'Delete article',
      {
        type: 'warning',
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        confirmButtonClass: 'el-button--danger'
      }
    )
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteArticleService(row.id)
    ElMessage.success('Article deleted.')
    await loadArticles()
  } catch {
    // The request handler reports the error. Keep the current list.
  } finally {
    deleting.value = false
  }
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})
function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}
</script>

<template>
  <PageContainer title="Articles" :aria-busy="loading || deleting">
    <template #extra>
      <el-button
        type="primary"
        :disabled="!channels || deleting"
        @click="startArticle"
        >New article</el-button
      >
    </template>
    <el-form class="filters" :inline="true" @submit.prevent="search">
      <el-form-item label="Category">
        <el-select
          v-model="filters.category"
          placeholder="All categories"
          aria-label="Category"
          clearable
        >
          <el-option
            v-for="item in channels"
            :key="item.id"
            :label="item.cate_name"
            :value="Number(item.id)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Status">
        <el-select
          v-model="filters.state"
          placeholder="All statuses"
          aria-label="Status"
          clearable
        >
          <el-option
            v-for="(label, value) in states"
            :key="value"
            :value="value"
            :label="label"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit">Search</el-button>
        <el-button @click="resetFilters">Reset</el-button>
      </el-form-item>
    </el-form>

    <el-empty
      v-if="failed"
      description="Could not load articles."
      :image-size="80"
    >
      <el-button @click="loadArticles">Try again</el-button>
    </el-empty>
    <div v-else v-loading="loading || deleting" class="results">
      <table aria-label="Articles">
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col">Date</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="article in articles" :key="article.id">
            <th scope="row">
              <ArticleTitle
                :text="article.title"
                @click="activeArticle = article"
              />
            </th>
            <td>{{ article.cate_name || 'Uncategorized' }}</td>
            <td class="date">{{ formatDate(article.pub_date) }}</td>
            <td>{{ states[article.state] || '—' }}</td>
            <td class="actions">
              <el-button
                class="preview-button"
                :icon="View"
                circle
                plain
                title="Preview article"
                :aria-label="'Preview article ' + article.title"
                aria-haspopup="dialog"
                @click="previewArticle(article.id)"
              />
              <el-button
                type="primary"
                :icon="Edit"
                circle
                plain
                title="Edit article"
                :aria-label="'Edit article ' + article.title"
                @click="activeArticle = article"
              />
              <el-button
                type="danger"
                :icon="Delete"
                circle
                plain
                title="Delete article"
                :aria-label="'Delete article ' + article.title"
                @click="deleteArticle(article)"
              />
            </td>
          </tr>
        </tbody>
      </table>
      <el-empty
        v-if="!loading && !articles.length"
        :description="
          category || state
            ? 'No articles match these filters.'
            : 'No articles yet.'
        "
        :image-size="90"
      >
        <el-button v-if="category || state" @click="resetFilters"
          >Clear filters</el-button
        >
        <el-button
          v-else-if="!channels?.length"
          @click="router.push('/article/channel')"
          >Add category</el-button
        >
      </el-empty>
      <el-pagination
        v-if="total"
        background
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="pageSizes"
        :total="total"
        :pager-count="5"
        layout="jumper, total, sizes, ->, prev, pager, next"
        @size-change="changeQuery({ size: $event })"
        @current-change="changeQuery({ page: $event })"
      />
    </div>
    <ArticlePreview
      :id="previewId"
      :summary="previewSummary"
      :channels="channels"
      @close="closePreview"
    />
    <ArticleDrawer
      v-if="activeArticle"
      :article="activeArticle"
      :channels="channels"
      @closed="activeArticle = null"
      @saved="onSaved"
    />
  </PageContainer>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 24px;
  margin-bottom: 18px;
}
.filters .el-form-item {
  margin: 0;
}
.filters .el-select {
  width: 218px;
}
.filters :deep(.el-select .el-input) {
  width: 100%;
  min-width: 0;
}
.results {
  min-height: 170px;
}
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  text-align: left;
  font-size: 14px;
  color: var(--el-text-color-regular);
}
th,
td {
  padding: 16px 12px;
  font-weight: 400;
  border-bottom: 1px solid var(--el-border-color-lighter);
  overflow-wrap: anywhere;
}
thead th {
  color: var(--el-text-color-secondary);
  font-weight: 600;
}
thead th:first-child {
  width: 30%;
}
thead th:nth-child(3) {
  width: max(104px, 18%);
}
thead th:last-child {
  width: 120px;
}
thead th:last-child,
.actions {
  text-align: center;
}
tbody tr:hover {
  background: var(--el-fill-color-lighter);
}
.actions,
.date {
  white-space: nowrap;
}
.actions .el-button + .el-button {
  margin-left: 8px;
}
.preview-button {
  width: var(--el-button-size, 32px);
  padding: 0;
  --el-button-bg-color: #fff6ec;
  --el-button-text-color: #b44a06;
  --el-button-border-color: #ffca96;
  --el-button-hover-bg-color: var(--cat-fur);
  --el-button-hover-border-color: var(--cat-fur);
  --el-button-hover-text-color: var(--cat-ink);
  --el-button-active-bg-color: #f58b2d;
  --el-button-active-border-color: #f58b2d;
  --el-button-active-text-color: var(--cat-ink);
}
.preview-button :deep(.el-icon) {
  font-size: 16px;
}
.el-pagination {
  justify-content: flex-end;
  margin-top: 36px;
  flex-wrap: wrap;
  row-gap: 12px;
}
.el-pagination :deep(.el-pagination__rightwrapper) {
  flex: 0 1 auto;
  margin-left: 16px;
}
@media (max-width: 1150px) {
  .filters {
    gap: 12px;
  }
  .filters .el-select {
    width: 150px;
  }
}
@media (max-width: 960px) {
  .filters .el-form-item:has(.el-select) {
    flex: 1 1 200px;
  }
  .filters :deep(.el-form-item__content) {
    min-width: 0;
  }
  .filters .el-select {
    width: 100%;
  }
  thead {
    display: none;
  }
  table,
  tbody {
    display: block;
  }
  tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 10px;
    padding: 14px 0;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }
  th,
  td {
    border: 0;
    padding: 0;
  }
  tbody th {
    grid-column: 1 / 3;
    min-width: 0;
  }
  .actions {
    grid-column: 3;
    grid-row: 1;
    text-align: right;
  }
  td {
    font-size: 12px;
  }
  td:nth-child(4) {
    text-align: right;
  }
  .el-pagination {
    justify-content: center;
    --el-pagination-button-width: 26px;
  }
  .el-pagination :deep(.el-pagination__jump) {
    display: none;
  }
}
@media (max-width: 600px) {
  .actions .el-button + .el-button {
    margin-left: 5px;
  }
  .filters {
    flex-direction: column;
  }
  .filters .el-form-item:has(.el-select) {
    flex: none;
  }
  .filters :deep(.el-form-item__label) {
    width: 76px;
    justify-content: flex-start;
  }
  .filters .el-form-item {
    width: 100%;
    min-width: 0;
  }
  .el-pagination {
    margin-top: 22px;
  }
  .el-pagination :deep(.el-pagination__sizes) {
    margin-right: 0;
  }
  .el-pagination :deep(.el-pagination__rightwrapper) {
    flex-basis: 100%;
    justify-content: center;
    margin-left: 0;
  }
  .el-pagination.is-background :deep(.el-pager li) {
    margin: 0 2px;
    min-width: 26px;
  }
}
</style>
