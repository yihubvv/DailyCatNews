import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { classroomApi } from './dev/classroomApi.js'
import { articleDemo } from './dev/articleDemo.js'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  cacheDir: mode === 'demo' ? 'node_modules/.vite-demo' : 'node_modules/.vite',
  plugins: [
    mode === 'demo' ? articleDemo() : classroomApi(),
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver({ importStyle: false })]
    }),
    Components({
      resolvers: [ElementPlusResolver({ importStyle: false })]
    })
  ],
  base: '/',
  optimizeDeps: {
    // Load shared components up front so the first login can open a lazy route.
    include: [
      'element-plus',
      'element-plus/es',
      '@element-plus/icons-vue',
      'axios',
      'quill',
      'element-plus/es/locale/lang/zh-cn',
      'vue-router',
      'pinia'
    ]
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
}))
