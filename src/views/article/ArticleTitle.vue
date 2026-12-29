<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({ text: { type: String, required: true } })
const label = ref()
const overflow = ref(0)

function measure() {
  const el = label.value
  overflow.value = Math.max(0, el.scrollWidth - el.clientWidth)
}

const observer = new ResizeObserver(measure)
onMounted(() => observer.observe(label.value))
onBeforeUnmount(() => observer.disconnect())
watch(() => props.text, measure, { flush: 'post' })
</script>

<template>
  <el-button type="primary" class="article-title">
    <span
      ref="label"
      class="title-text"
      :class="{ truncated: overflow }"
      :style="{
        '--offset': -overflow + 'px',
        '--duration': Math.max(1.2, overflow / 36) + 's'
      }"
      >{{ text }}</span
    >
  </el-button>
</template>

<style scoped>
.article-title {
  max-width: 100%;
  text-align: left;
  white-space: nowrap;
  line-height: 1.55;
}
/* Keep the scrolling text inside the button's padding and tabby stripes. */
.article-title > :deep(span) {
  display: block;
  min-width: 0;
  overflow: hidden;
}
.title-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (prefers-reduced-motion: no-preference) {
  .article-title:is(:hover, :focus-visible) .truncated {
    overflow: visible;
    animation: read-title var(--duration) linear 350ms infinite alternate;
  }
}
@keyframes read-title {
  0%,
  10% {
    transform: translateX(0);
  }
  90%,
  100% {
    transform: translateX(var(--offset));
  }
}
</style>
