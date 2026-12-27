<script setup>
defineProps({
  title: { type: String, required: true }
})
</script>

<template>
  <el-card class="page-container">
    <template #header>
      <div class="header">
        <h1>{{ title }}</h1>
        <div v-if="$slots.extra" class="extra">
          <slot name="extra" />
        </div>
      </div>
    </template>
    <slot />
  </el-card>
</template>

<style scoped>
.page-container {
  flex: 1 0 auto;
  min-width: 0;
}

.header,
.extra {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header {
  justify-content: space-between;
  min-height: 32px;
}

h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 400;
}

.extra {
  margin-left: auto;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

@media (max-width: 600px) {
  .page-container {
    --el-card-padding: 12px;
  }
  .header,
  .extra {
    gap: 8px;
  }
}
</style>
