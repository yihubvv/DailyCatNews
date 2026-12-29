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

// The course API can return Chinese errors. Keep the original response for
// callers and show a message in English for the action that failed.
function errorMessage(config, message) {
  if (
    typeof message === 'string' &&
    message.trim() &&
    !/\p{Script=Han}/u.test(message)
  )
    return message
  if (config?.url === '/my/updatepwd')
    return 'Could not change your password. Check your current password.'
  if (
    config?.url === '/my/cate/add' ||
    (config?.url === '/my/cate/info' && config.method === 'put')
  )
    return 'Could not save the category. Check that the name and alias are unique.'
  if (config?.method === 'delete')
    return 'Could not delete this item. Please try again.'
  if (config?.method === 'get')
    return 'Could not load the data. Please try again.'
  return 'Could not save your changes. Please try again.'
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
      ElMessage.error(errorMessage(config, data?.message))
    }
    return Promise.reject(data)
  },
  (error) => {
    if (axios.isCancel(error) || error.config?.skipAuth)
      return Promise.reject(error)
    if (error.response?.status === 401) {
      expireSession(error.config)
    } else {
      ElMessage.error(
        error.response
          ? errorMessage(error.config, error.response.data?.message)
          : 'Could not reach the server. Please try again later.'
      )
    }
    return Promise.reject(error)
  }
)

export default request
