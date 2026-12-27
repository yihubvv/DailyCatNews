import axios from 'axios'
import request, { baseURL } from '@/utils/request'

export const getChannelListService = () => request.get('/my/cate/list')

export const addChannelService = ({ cate_name, cate_alias }) =>
  request.post('/my/cate/add', { cate_name, cate_alias })

export const editChannelService = ({ id, cate_name, cate_alias }) =>
  request.put('/my/cate/info', { id, cate_name, cate_alias })

export const deleteChannelService = (id) =>
  request.delete('/my/cate/del', { params: { id } })

export const getArticleListService = (params) =>
  request.get('/my/article/list', { params })

export const getArticleService = (id) =>
  request.get('/my/article/info', { params: { id } })

export const deleteArticleService = (id) =>
  request.delete('/my/article/info', { params: { id } })

export function saveArticleService(
  { id, title, cate_id, content, cover_img },
  state
) {
  const data = new FormData()
  data.append('title', title.trim())
  data.append('cate_id', cate_id)
  data.append('content', content)
  data.append('cover_img', cover_img)
  data.append('state', state)
  if (!id) return request.post('/my/article/add', data)
  data.append('id', id)
  return request.put('/my/article/info', data)
}

// 编辑时接口仍然需要图片文件。只从课程服务读取封面，不附带登录凭证。
export async function getArticleCover(path) {
  const { pathname } = new URL(path, window.location.origin)
  if (!pathname.startsWith('/uploads/')) throw new Error('封面地址无效')
  const { data } = await axios.get(baseURL + pathname, {
    responseType: 'blob',
    timeout: 12000
  })
  return new File([data], pathname.split('/').pop(), { type: data.type })
}
