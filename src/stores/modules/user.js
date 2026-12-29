import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getUserInfoService } from '@/api/user'

// Persist only the token. Fetch a fresh profile when the dashboard opens.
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
      // Discard the result if the user logged out or switched accounts.
      if (session !== token.value) return
      if (!data.data?.username)
        throw new Error('The profile is missing a username.')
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
