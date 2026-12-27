import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getUserInfoService } from '@/api/user'

// 仅保存登录凭证。每次进入后台，都向服务端获取当前用户的信息。
export const useUserStore = defineStore(
  'big-user',
  () => {
    const token = ref('')
    const user = ref({})
    const setToken = (newToken) => {
      token.value = newToken
      user.value = {}
    }
    const removeToken = () => {
      setToken('')
    }
    async function getUser() {
      const session = token.value
      if (!session) return
      const { data } = await getUserInfoService()
      // 退出或切换账号时，忽略旧请求返回的资料。
      if (session !== token.value) return
      if (!data.data?.username) throw new Error('用户资料不完整')
      user.value = data.data
    }

    return {
      token,
      user,
      getUser,
      setToken,
      removeToken
    }
  },
  {
    persist: { paths: ['token'] }
  }
)
