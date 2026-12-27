<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit } from '@element-plus/icons-vue'
import { deleteChannelService, getChannelListService } from '@/api/article'
import PageContainer from '@/components/PageContainer.vue'
import ChannelDialog from './ChannelDialog.vue'

const mobile = window.matchMedia('(max-width: 600px)')
const compact = ref(mobile.matches)
function resizeTable() {
  compact.value = mobile.matches
}
onMounted(() => mobile.addEventListener('change', resizeTable))
onUnmounted(() => mobile.removeEventListener('change', resizeTable))

const dialog = ref()
const channels = ref([])
const loading = ref(true)
const failed = ref(false)

async function loadChannels() {
  loading.value = true
  failed.value = false
  try {
    const { data } = await getChannelListService()
    channels.value = data.data || []
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

onMounted(loadChannels)

const deleting = ref(false)
async function deleteChannel(channel) {
  if (loading.value || deleting.value) return
  try {
    await ElMessageBox.confirm(
      '确定要删除分类“' + channel.cate_name + '”吗？',
      '删除分类',
      {
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
        customClass: 'delete-confirm'
      }
    )
  } catch {
    return
  }

  deleting.value = true
  try {
    await deleteChannelService(channel.id)
    ElMessage.success('删除分类成功')
    await loadChannels()
  } catch {
    // 请求拦截器会显示失败原因，保留原有列表。
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <PageContainer title="文章分类" :aria-busy="loading || deleting">
    <template #extra>
      <el-button :disabled="loading || deleting" @click="dialog.open()">
        添加分类
      </el-button>
    </template>

    <el-empty v-if="failed" description="分类加载失败" :image-size="80">
      <el-button @click="loadChannels">重新加载</el-button>
    </el-empty>
    <el-table
      v-else
      v-loading="loading || deleting"
      :data="channels"
      row-key="id"
      aria-label="文章分类"
      class="channel-table"
    >
      <el-table-column type="index" label="序号" :width="compact ? 38 : 100" />
      <el-table-column prop="cate_name" label="分类名称" min-width="64">
        <template #default="{ row }">
          <router-link
            :to="{ path: '/article/manage', query: { cate_id: row.id } }"
            :aria-label="'查看' + row.cate_name + '分类的文章'"
            title="查看文章"
          >
            {{ row.cate_name }}
          </router-link>
        </template>
      </el-table-column>
      <el-table-column prop="cate_alias" label="分类别名" min-width="64" />
      <el-table-column label="操作" :width="compact ? 80 : 150">
        <template #default="{ row }">
          <el-button
            type="primary"
            :icon="Edit"
            :aria-label="'编辑' + row.cate_name + '分类'"
            title="编辑分类"
            circle
            plain
            @click="dialog.open(row)"
          />
          <el-button
            type="danger"
            :icon="Delete"
            :aria-label="'删除' + row.cate_name + '分类'"
            title="删除分类"
            circle
            plain
            @click="deleteChannel(row)"
          />
        </template>
      </el-table-column>
      <template #empty>
        <el-empty v-if="!loading" description="暂无文章分类" :image-size="90" />
      </template>
    </el-table>
    <ChannelDialog ref="dialog" @success="loadChannels" />
  </PageContainer>
</template>

<style scoped>
.channel-table a {
  color: inherit;
  text-decoration: none;
}
.channel-table a:hover,
.channel-table a:focus-visible {
  color: var(--el-color-primary);
  text-decoration: underline;
}
@media (max-width: 600px) {
  .channel-table :deep(.cell) {
    padding: 0 3px;
    font-size: 13px;
  }
  .el-button + .el-button {
    margin-left: 6px;
  }
}
</style>
