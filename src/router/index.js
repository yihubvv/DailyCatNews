import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores'

// Web history uses paths like /login. Hash history uses /#/login.
// Vite sets BASE_URL from the base option in vite.config.js.
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/LoginPage.vue')
    },
    {
      path: '/',
      component: () => import('@/views/layout/LayoutContainer.vue'),
      redirect: '/article/manage',
      children: [
        {
          path: '/article/manage',
          component: () => import('@/views/article/ArticleManage.vue')
        },
        {
          path: '/article/channel',
          component: () => import('@/views/article/ArticleChannel.vue')
        },
        {
          path: '/user/profile',
          component: () => import('@/views/user/UserProfile.vue')
        },
        {
          path: '/user/avatar',
          component: () => import('@/views/user/UserAvatar.vue')
        },
        {
          path: '/user/password',
          component: () => import('@/views/user/UserPassword.vue')
        }
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

// Login and registration share one public page. All other routes require a session.
router.beforeEach((to) => {
  if (to.name === 'login') return true
  if (!useUserStore().token) {
    return { name: 'login', query: { redirect: to.fullPath }, replace: true }
  }
})

export default router
