<script setup>
import PageContainer from '@/components/PageContainer.vue'
import { usePanelExit } from '@/composables/usePanelExit'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  ArrowDown,
  User,
  Crop,
  EditPen,
  SwitchButton,
  Expand
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores'
import defaultAvatar from '@/assets/default.png'
import DashboardMenu from './DashboardMenu.vue'

const router = useRouter()
const userStore = useUserStore()
const { page, navigating, leaving, replaceAfterExit } = usePanelExit(
  '.desktop-menu, .topbar, .content, .footer'
)
const menuOpen = ref(false)
const accountTrigger = ref()
const accountOpen = ref(false)
const loading = ref(true)
const displayName = computed(
  () => userStore.user.nickname || userStore.user.username
)

async function loadProfile() {
  loading.value = true
  try {
    await userStore.getUser()
  } catch {
    // Expired sessions redirect to login. Network failures show a retry button.
  } finally {
    loading.value = false
  }
}
onMounted(loadProfile)

function onAccountVisibility(visible) {
  // Keep the closing menu from reclaiming focus as it slides under the pointer.
  if (!visible && document.activeElement?.closest('.account-menu')) {
    accountTrigger.value?.focus({ preventScroll: true })
  }
  accountOpen.value = visible
}

async function handleCommand(command) {
  if (navigating.value) return
  if (command !== 'logout') {
    await router.push(command)
    return
  }
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '退出登录', {
      type: 'warning',
      confirmButtonText: '确定退出',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  // End the persisted session immediately. Keep the profile visible during exit.
  userStore.token = ''
  try {
    await replaceAfterExit('/login')
  } finally {
    if (!userStore.token) userStore.removeToken()
  }
}
</script>

<template>
  <el-container
    ref="page"
    class="dashboard"
    :class="{ 'is-leaving': leaving }"
    lang="zh-CN"
    :inert="navigating"
  >
    <el-aside class="desktop-menu" width="200px">
      <DashboardMenu />
    </el-aside>
    <el-container direction="vertical" class="dashboard-main">
      <el-header class="topbar">
        <button
          class="tabby-button menu-toggle"
          aria-label="打开导航"
          :aria-expanded="menuOpen"
          @click="menuOpen = true"
        >
          <el-icon><Expand /></el-icon>
        </button>
        <div class="identity">
          Welcome! <strong>{{ displayName || '…' }}</strong>
        </div>
        <el-dropdown
          trigger="click"
          placement="bottom-end"
          @visible-change="onAccountVisibility"
          @command="handleCommand"
        >
          <button
            ref="accountTrigger"
            class="text-link account-trigger"
            aria-label="用户菜单"
          >
            <el-avatar
              :key="userStore.user.user_pic"
              :src="userStore.user.user_pic || defaultAvatar"
              :size="40"
            >
              <img :src="defaultAvatar" alt="" />
            </el-avatar>
            <el-icon><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu class="account-menu" :inert="!accountOpen">
              <el-dropdown-item :icon="User" command="/user/profile"
                >基本资料</el-dropdown-item
              >
              <el-dropdown-item :icon="Crop" command="/user/avatar"
                >更换头像</el-dropdown-item
              >
              <el-dropdown-item :icon="EditPen" command="/user/password"
                >重置密码</el-dropdown-item
              >
              <el-dropdown-item :icon="SwitchButton" command="logout" divided
                >退出登录</el-dropdown-item
              >
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>
      <el-main class="content">
        <router-view v-if="!loading && userStore.user.username" />
        <PageContainer v-else title="用户资料" :aria-busy="loading">
          <el-skeleton
            v-if="loading"
            :rows="4"
            animated
            aria-label="正在加载用户资料"
          />
          <el-empty v-else description="无法加载用户资料">
            <el-button type="primary" @click="loadProfile">重新加载</el-button>
          </el-empty>
        </PageContainer>
      </el-main>
      <el-footer class="footer">大事件 ©2023 Created by 黑马程序员</el-footer>
    </el-container>
    <el-drawer
      v-model="menuOpen"
      direction="ltr"
      size="220px"
      :with-header="false"
      title="主导航"
      class="mobile-menu"
      destroy-on-close
    >
      <DashboardMenu @select="menuOpen = false" />
    </el-drawer>
  </el-container>
</template>

<style lang="scss" scoped>
.dashboard {
  min-height: 100vh;
  min-height: 100dvh;
  overflow: clip;
  background: #f5f5f5;
  color: #303133;
}

// Animate the persistent layout once, even when the page inside it changes.
@media (prefers-reduced-motion: no-preference) {
  .desktop-menu,
  .topbar,
  .content,
  .footer {
    animation: dashboard-in 1s cubic-bezier(0.3, 0.65, 0.25, 1) backwards;
  }

  .desktop-menu {
    --enter-from: translateX(-100%);
  }

  .topbar {
    --enter-from: translateY(-100%);
    animation-delay: 70ms;
  }

  .content,
  .footer {
    --enter-from: translateY(100vh);
    animation-delay: 140ms;
  }

  .is-leaving :is(.desktop-menu, .topbar, .content, .footer) {
    animation: none;
    transform: var(--enter-from);
    opacity: 0;
    transition: transform 1s, opacity 1s;
    transition-timing-function: cubic-bezier(0.5, 0, 0.8, 0.5);
  }
}

@keyframes dashboard-in {
  from {
    transform: var(--enter-from);
    opacity: 0;
  }
}

.desktop-menu {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  background: var(--cat-fur);
}
.dashboard-main {
  min-width: 0;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  background: white;
}
.identity {
  flex: 1;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.account-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 3px;
  border-radius: 6px;
}
.menu-toggle {
  --stripe-width: 5px;
  display: none;
  align-items: center;
  padding: 4px 8px;
  font-size: 22px;
}
.content {
  display: flex;
  flex-direction: column;
  padding: 20px;
  overflow: visible;
}
.footer {
  display: grid;
  place-items: center;
  color: #666;
  font-size: 14px;
}
@media (max-width: 760px) {
  .desktop-menu {
    display: none;
  }
  .menu-toggle {
    display: flex;
  }
  .topbar {
    padding: 0 12px;
    gap: 7px;
  }
  .identity {
    font-size: 14px;
  }
  .account-trigger {
    gap: 4px;
  }
  .content {
    padding: 12px;
  }
  .footer {
    height: 44px;
    font-size: 12px;
  }
}
</style>
