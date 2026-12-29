import axios from 'axios'
import { useUserStore } from '@/stores'
import { ElMessage } from 'element-plus'
import router from '@/router'

export const baseURL = import.meta.env.DEV
  ? '/course-api'
  : 'https://big-event-vue-api-t.itheima.net'
const request = axios.create({ baseURL, timeout: 15000 })

// Keep credentials from previous sessions out of login and registration requests.
request.interceptors.request.use((config) => {
  const { token } = useUserStore()
  if (token && !config.skipAuth) config.headers.Authorization = token
  return config
})

// Ignore stale requests so they cannot sign out a newer session.
function expireSession(config) {
  const store = useUserStore()
  if (!store.token || config?.headers?.Authorization !== store.token) return
  store.removeToken()
  router.replace('/login')
  ElMessage.warning('Your session expired. Please log in again.')
}

request.interceptors.response.use(
  (response) => {
    const { data, config } = response
    if (data?.code === 0) return response
    // The login and registration forms handle their own errors in English.
    if (config.skipAuth) return Promise.reject(data)
    if (data?.code === 401) {
      expireSession(config)
    } else {
      ElMessage.error(data?.message || '课程接口暂时不可用，请稍后重试')
    }
    return Promise.reject(data)
  },
  (error) => {
    if (error.config?.skipAuth) return Promise.reject(error)
    if (error.response?.status === 401) {
      expireSession(error.config)
    } else {
      ElMessage.error(
        error.response?.data?.message || '无法连接课程接口，请稍后重试'
      )
    }
    return Promise.reject(error)
  }
)

export default request
