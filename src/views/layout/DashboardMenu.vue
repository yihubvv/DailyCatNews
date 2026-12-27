<script setup>
import { useRoute } from 'vue-router'
import {
  Management,
  Promotion,
  UserFilled,
  User,
  Crop,
  EditPen
} from '@element-plus/icons-vue'

const route = useRoute()
defineEmits(['select'])
</script>

<template>
  <nav class="dashboard-nav" aria-label="主导航">
    <div class="brand">
      <img src="@/assets/logo.png" alt="大事件" width="120" />
    </div>
    <el-menu
      router
      :default-active="route.path"
      :default-openeds="route.path.startsWith('/user/') ? ['account'] : []"
      background-color="#232323"
      text-color="#fff"
      active-text-color="#ffd04b"
      @select="$emit('select')"
    >
      <el-menu-item index="/article/channel">
        <el-icon><Management /></el-icon>文章分类
      </el-menu-item>
      <el-menu-item index="/article/manage">
        <el-icon><Promotion /></el-icon>文章管理
      </el-menu-item>
      <el-sub-menu index="account">
        <template #title>
          <el-icon><UserFilled /></el-icon>个人中心
        </template>
        <el-menu-item index="/user/profile">
          <el-icon><User /></el-icon>基本资料
        </el-menu-item>
        <el-menu-item index="/user/avatar">
          <el-icon><Crop /></el-icon>更换头像
        </el-menu-item>
        <el-menu-item index="/user/password">
          <el-icon><EditPen /></el-icon>重置密码
        </el-menu-item>
      </el-sub-menu>
    </el-menu>
  </nav>
</template>

<style lang="scss" scoped>
.dashboard-nav {
  background: #232323;
  min-height: 100%;
  overflow: hidden;
}
.brand {
  display: grid;
  place-items: center;
  height: 120px;
}
.el-menu {
  border: 0;
  --el-menu-hover-bg-color: #303030;
}
.el-menu :deep(.el-icon) {
  font-size: 17px;
  margin-right: 9px;
}
</style>
