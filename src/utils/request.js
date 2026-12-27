import axios from 'axios'
import { useUserStore } from '@/stores'
import { ElMessage } from 'element-plus'
import router from '@/router'

export const baseURL = import.meta.env.DEV
  ? '/course-api'
  : 'https://big-event-vue-api-t.itheima.net'
const request = axios.create({ baseURL, timeout: 15000 })

// 登录和注册不携带旧账号的凭证。
request.interceptors.request.use((config) => {
  const { token } = useUserStore()
  if (token && !config.skipAuth) config.headers.Authorization = token
  return config
})

// 旧请求不能把刚登录的新账号退出。
function expireSession(config) {
  if (config?.skipAuth) return
  const store = useUserStore()
  if (!store.token || config?.headers?.Authorization !== store.token) return
  store.removeToken()
  router.replace('/login')
  ElMessage.warning('登录已过期，请重新登录')
}

request.interceptors.response.use(
  (response) => {
    const { data, config } = response
    if (data?.code === 0) return response
    if (data?.code === 401 && !config.skipAuth) {
      expireSession(config)
    } else {
      ElMessage.error(data?.message || '课程接口暂时不可用，请稍后重试')
    }
    return Promise.reject(data)
  },
  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuth) {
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
