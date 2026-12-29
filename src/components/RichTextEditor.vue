<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: Boolean
})
const emit = defineEmits(['update:modelValue'])
const container = ref()
let editor

function updateContent() {
  const content = editor.getText().trim() ? editor.getSemanticHTML() : ''
  emit('update:modelValue', content)
}

onMounted(() => {
  editor = new Quill(container.value, {
    theme: 'snow',
    bounds: container.value.parentElement,
    placeholder: 'Write your article here',
    readOnly: props.disabled,
    formats: [
      'header',
      'bold',
      'italic',
      'underline',
      'strike',
      'blockquote',
      'list',
      'link'
    ],
    modules: {
      toolbar: [
        [{ header: 2 }, { header: 3 }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ list: 'ordered' }, { list: 'bullet' }, 'blockquote'],
        ['link', 'clean']
      ]
    }
  })
  editor.root.setAttribute('role', 'textbox')
  editor.root.setAttribute('aria-label', 'Article content')
  editor.root.setAttribute('aria-multiline', 'true')
  if (props.modelValue) {
    editor.setContents(
      editor.clipboard.convert({ html: props.modelValue }),
      'silent'
    )
  }
  editor.on('text-change', updateContent)
})

watch(
  () => props.disabled,
  (disabled) => editor?.enable(!disabled)
)
onBeforeUnmount(() => editor?.off('text-change', updateContent))
</script>

<template>
  <div class="rich-text">
    <div ref="container"></div>
  </div>
</template>

<style scoped>
.rich-text {
  width: 100%;
  min-width: 0;
  line-height: normal;
}
.rich-text :deep(.ql-toolbar) {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  border-radius: 4px 4px 0 0;
  border-color: var(--el-border-color);
}
.rich-text :deep(.ql-toolbar::after) {
  content: none;
}
.rich-text :deep(.ql-toolbar .ql-formats) {
  display: flex;
  margin: 0;
}
.rich-text :deep(.ql-container) {
  border-radius: 0 0 4px 4px;
  border-color: var(--el-border-color);
  height: auto;
  font-family: inherit;
  font-size: 15px;
}
.rich-text :deep(.ql-editor) {
  min-height: 195px;
  max-height: 45vh;
  line-height: 1.7;
}
.rich-text :deep(.ql-editor.ql-blank::before) {
  font-style: normal;
  color: var(--el-text-color-placeholder);
}
.rich-text :deep(.ql-tooltip) {
  z-index: 1;
  max-width: 100%;
  white-space: normal;
}
</style>
