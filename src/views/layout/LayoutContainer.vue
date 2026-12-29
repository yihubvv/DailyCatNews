<script setup>
import PageContainer from '@/components/PageContainer.vue'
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
const menuOpen = ref(false)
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

async function handleCommand(command) {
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
  userStore.removeToken()
  await router.replace('/login')
}
</script>

<template>
  <el-container class="dashboard" lang="zh-CN">
    <el-aside class="desktop-menu" width="200px">
      <DashboardMenu />
    </el-aside>
    <el-container direction="vertical" class="dashboard-main">
      <el-header class="topbar">
        <button
          class="menu-toggle"
          aria-label="打开导航"
          :aria-expanded="menuOpen"
          @click="menuOpen = true"
        >
          <el-icon><Expand /></el-icon>
        </button>
        <div class="identity">
          黑马程序员：<strong>{{ displayName || '…' }}</strong>
        </div>
        <el-dropdown
          trigger="click"
          placement="bottom-end"
          @command="handleCommand"
        >
          <button class="account-trigger" aria-label="用户菜单">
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
            <el-dropdown-menu class="account-menu">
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
  background: #f5f5f5;
  color: #303133;
}
.desktop-menu {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  background: #232323;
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
.account-trigger,
.menu-toggle {
  align-items: center;
  padding: 3px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: #697181;
  border-radius: 6px;
}
.account-trigger {
  display: flex;
  gap: 10px;
}
.menu-toggle {
  display: none;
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
