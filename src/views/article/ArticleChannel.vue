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
      `Delete the category “${channel.cate_name}”?`,
      'Delete category',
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
    await deleteChannelService(channel.id)
    ElMessage.success('Category deleted.')
    await loadChannels()
  } catch {
    // The request interceptor reports the error. Keep the current list.
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <PageContainer title="Categories" :aria-busy="loading || deleting">
    <template #extra>
      <el-button :disabled="loading || deleting" @click="dialog.open()">
        Add category
      </el-button>
    </template>

    <el-empty
      v-if="failed"
      description="Could not load categories."
      :image-size="80"
    >
      <el-button @click="loadChannels">Try again</el-button>
    </el-empty>
    <el-table
      v-else
      v-loading="loading || deleting"
      :data="channels"
      row-key="id"
      aria-label="Categories"
      class="channel-table"
    >
      <el-table-column
        type="index"
        label="#"
        align="center"
        :width="compact ? 36 : 64"
      />
      <el-table-column prop="cate_name" label="Name" min-width="64">
        <template #default="{ row }">
          <router-link
            :to="{ path: '/article/manage', query: { cate_id: row.id } }"
            :aria-label="`View articles in ${row.cate_name}`"
            title="View articles"
          >
            {{ row.cate_name }}
          </router-link>
        </template>
      </el-table-column>
      <el-table-column prop="cate_alias" label="Alias" min-width="64" />
      <el-table-column
        label="Actions"
        align="center"
        :width="compact ? 84 : 120"
      >
        <template #default="{ row }">
          <el-button
            type="primary"
            :icon="Edit"
            :aria-label="`Edit category ${row.cate_name}`"
            title="Edit category"
            circle
            plain
            @click="dialog.open(row)"
          />
          <el-button
            type="danger"
            :icon="Delete"
            :aria-label="`Delete category ${row.cate_name}`"
            title="Delete category"
            circle
            plain
            @click="deleteChannel(row)"
          />
        </template>
      </el-table-column>
      <template #empty>
        <el-empty
          v-if="!loading"
          description="No categories yet."
          :image-size="90"
        />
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
