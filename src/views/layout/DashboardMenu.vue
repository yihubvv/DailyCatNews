<script setup>
import { shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import {
  Management,
  Promotion,
  UserFilled,
  User,
  Crop,
  EditPen
} from '@element-plus/icons-vue'
import catSheet from '@/assets/menu-cats.jpg'
import { menuCats } from './menuCats'

const route = useRoute()
defineEmits(['select'])

const hoveredTab = shallowRef(null)
const cat = shallowRef(null)

function showCat({ target, pointerType }) {
  // Entering an icon or label inside the same row shouldn't change its cat.
  if (pointerType === 'touch') return
  if (!target.matches('.el-menu-item, .el-sub-menu__title')) return

  const choices = menuCats.filter((pose) => pose !== cat.value)
  cat.value = choices[Math.floor(Math.random() * choices.length)]
  hoveredTab.value = target
}

function hideCat({ target }) {
  if (target === hoveredTab.value) hoveredTab.value = null
}
</script>

<template>
  <nav
    class="dashboard-nav"
    aria-label="Main navigation"
    @pointerenter.capture="showCat"
    @pointerleave.capture="hideCat"
  >
    <div class="brand">
      <img
        src="@/assets/dailycatnews-logo.png"
        alt="DailyCatNews"
        width="160"
      />
    </div>
    <el-menu
      router
      :default-active="route.path"
      :default-openeds="route.path.startsWith('/user/') ? ['account'] : []"
      @select="$emit('select')"
    >
      <el-menu-item index="/article/channel">
        <el-icon><Management /></el-icon>Categories
      </el-menu-item>
      <el-menu-item index="/article/manage">
        <el-icon><Promotion /></el-icon>Articles
      </el-menu-item>
      <el-sub-menu index="account">
        <template #title>
          <el-icon><UserFilled /></el-icon>Account
        </template>
        <el-menu-item index="/user/profile">
          <el-icon><User /></el-icon>Profile
        </el-menu-item>
        <el-menu-item index="/user/avatar">
          <el-icon><Crop /></el-icon>Avatar
        </el-menu-item>
        <el-menu-item index="/user/password">
          <el-icon><EditPen /></el-icon>Password
        </el-menu-item>
      </el-sub-menu>
    </el-menu>
    <Teleport v-if="hoveredTab" :to="hoveredTab">
      <svg
        :key="cat.viewBox"
        class="menu-cat"
        :viewBox="cat.viewBox"
        aria-hidden="true"
        focusable="false"
      >
        <image
          :href="catSheet"
          width="501"
          height="807"
          :style="{ clipPath: cat.clipPath }"
        />
      </svg>
    </Teleport>
    <div class="sleeping-cat" aria-hidden="true"></div>
  </nav>
</template>

<style lang="scss" scoped>
.dashboard-nav {
  display: grid;
  grid-template-rows: auto auto 1fr;
  background: var(--cat-fur);
  min-height: 100%;
  overflow: hidden;
}
.brand {
  display: grid;
  place-items: center;
  height: 120px;
}
.menu-cat {
  position: absolute;
  right: 12px;
  top: 50%;
  translate: 0 -50%;
  width: 48px;
  height: 42px;
  pointer-events: none;
  filter: drop-shadow(0 2px 1px rgba(95, 45, 8, 0.16));
}
.el-sub-menu__title .menu-cat {
  right: 44px;
  width: 40px;
  height: 40px;
}
@media (prefers-reduced-motion: no-preference) {
  .menu-cat {
    animation: cat-peek 240ms cubic-bezier(0.2, 0.85, 0.35, 1.25);
  }
}
@keyframes cat-peek {
  from {
    opacity: 0;
    transform: translateX(8px) scale(0.8) rotate(6deg);
  }
}
.sleeping-cat {
  place-self: end center;
  margin: 20px 0 28px;
  filter: drop-shadow(0 3px 1px rgba(95, 45, 8, 0.22));
}
.sleeping-cat::before {
  content: '';
  display: block;
  width: 154px;
  height: 72px;
  // Show just the cat from the original screenshot, excluding the white canvas.
  background: url('@/assets/sleeping-cat.png') -76px -60px no-repeat;
  clip-path: path(
    'M2.5 42 Q3 39 11.5 39 Q13 34 18.7 30 L17.8 23 Q18 19 24.6 26.6 Q29 23 38.5 24.4 Q44 19 53 16 Q67 7 96.4 13 C94.6 9 98 4 102.5 2 Q107 4 105.5 11 Q112.5 17 113.7 23.8 Q117.5 28 120.3 35.5 Q127 42 133 44.4 Q140 47.2 144.4 55.8 L150 60 Q152 63 148.4 66.5 Q142.5 71 131.5 58 Q121 69.2 88 66.5 Q53 69.5 28.2 60.3 Q15 60 11.3 51 Q4 46.8 2.5 42Z'
  );
}
.dashboard-nav :deep(.el-menu) {
  border: 0;
  --el-menu-bg-color: var(--cat-fur);
  --el-menu-text-color: var(--cat-ink);
  --el-menu-active-color: var(--cat-ink);
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.25);
}
.dashboard-nav :deep(.el-menu-item.is-active) {
  background-color: #fff3e7;
  box-shadow: inset 4px 0 var(--cat-ink);
  font-weight: 600;
}
.el-menu :deep(.el-icon:not(.el-sub-menu__icon-arrow)) {
  font-size: 17px;
  margin-right: 9px;
}
</style>
