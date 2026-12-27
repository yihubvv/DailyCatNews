<script setup>
import PageContainer from '@/components/PageContainer.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getArticleListService, getChannelListService } from '@/api/article'

const route = useRoute()
const router = useRouter()
const channels = ref(null)
const articles = ref([])
const loading = ref(true)
const failed = ref(false)
const total = ref(0)
const pageSize = 10
const states = ['已发布', '草稿']

// 分类页通过网址传入 cate_id，刷新页面也能保留筛选条件。
const category = computed(() => Number(route.query.cate_id) || undefined)
const status = computed(() =>
  states.includes(route.query.state) ? route.query.state : undefined
)
const page = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))

function changeQuery(changes) {
  router.replace({ query: { ...route.query, page: undefined, ...changes } })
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
        pagesize: pageSize,
        cate_id: category.value,
        state: status.value
      }),
      channels.value ? null : getChannelListService()
    ])
    // 快速切换分类时，只显示最后一次请求的结果。
    if (request !== latestRequest) return
    if (groups) channels.value = groups.data.data || []
    articles.value = list.data.data || []
    total.value = Number(list.data.total ?? articles.value.length)
    if (page.value > 1 && !articles.value.length) changeQuery({})
  } catch {
    if (request === latestRequest) failed.value = true
  } finally {
    if (request === latestRequest) loading.value = false
  }
}

watch([category, status, page], loadArticles, { immediate: true })

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const pad = (number) => String(number).padStart(2, '0')
  const day = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ]
  return (
    day.join('-') + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
  )
}
</script>

<template>
  <PageContainer title="文章管理" :aria-busy="loading">
    <template #extra>
      <span v-if="!loading && !failed" aria-live="polite">
        共 {{ total }} 篇文章
      </span>
    </template>
    <div class="filters">
      <el-select
        :model-value="category"
        placeholder="全部分类"
        aria-label="文章分类"
        clearable
        @change="changeQuery({ cate_id: $event || undefined })"
      >
        <el-option
          v-for="item in channels"
          :key="item.id"
          :label="item.cate_name"
          :value="Number(item.id)"
        />
      </el-select>
      <el-select
        :model-value="status"
        placeholder="全部状态"
        aria-label="发布状态"
        clearable
        @change="changeQuery({ state: $event || undefined })"
      >
        <el-option v-for="state in states" :key="state" :value="state" />
      </el-select>
      <el-button
        :disabled="!category && !status && page === 1"
        @click="changeQuery({ cate_id: undefined, state: undefined })"
        >重置</el-button
      >
    </div>
    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty v-else-if="failed" description="文章加载失败" :image-size="80">
      <el-button @click="loadArticles">重新加载</el-button>
    </el-empty>
    <el-empty
      v-else-if="!articles.length"
      :description="category || status ? '没有符合筛选条件的文章' : '暂无文章'"
      :image-size="90"
    />
    <template v-else>
      <table aria-label="文章列表">
        <thead>
          <tr>
            <th scope="col">文章标题</th>
            <th scope="col">分类</th>
            <th scope="col">发布时间</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="article in articles" :key="article.id">
            <th scope="row">{{ article.title }}</th>
            <td>{{ article.cate_name || '未分类' }}</td>
            <td class="date">{{ formatDate(article.pub_date) }}</td>
            <td>
              <el-tag
                :type="article.state === '已发布' ? 'success' : 'info'"
                effect="light"
              >
                {{ article.state || '—' }}
              </el-tag>
            </td>
          </tr>
        </tbody>
      </table>
      <el-pagination
        :current-page="page"
        :page-size="pageSize"
        :total="total"
        :pager-count="5"
        hide-on-single-page
        layout="prev, pager, next"
        @current-change="changeQuery({ page: $event })"
      />
    </template>
  </PageContainer>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: minmax(0, 176px) minmax(0, 148px) auto;
  justify-content: start;
  gap: 12px;
  margin-bottom: 20px;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 14px;
  color: var(--el-text-color-regular);
}
th,
td {
  padding: 15px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  overflow-wrap: anywhere;
}
th {
  font-weight: 500;
}
thead {
  background: var(--el-fill-color-light);
}
thead th:first-child {
  width: 44%;
}
tbody th {
  color: var(--el-text-color-primary);
}
tbody tr:hover {
  background: var(--el-fill-color-lighter);
}
.date {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.el-pagination {
  justify-content: flex-end;
  margin-top: 20px;
  flex-wrap: wrap;
  --el-pagination-button-width: 28px;
}
@media (max-width: 860px) {
  .filters {
    gap: 7px;
  }
  .filters .el-button {
    padding: 8px;
  }
  thead {
    display: none;
  }
  tbody,
  table {
    display: block;
  }
  tbody tr {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 14px 0;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }
  th,
  td {
    border: 0;
    padding: 0;
  }
  tbody th {
    font-size: 15px;
  }
  td {
    font-size: 12px;
    color: var(--el-text-color-regular);
  }
  td:last-child {
    grid-column: 2;
    grid-row: 1;
    justify-self: end;
  }
}
</style>
