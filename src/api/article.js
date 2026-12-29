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

export const getArticleService = (id, signal) =>
  request.get('/my/article/info', { params: { id }, signal })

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

// Both the reader and editor load covers from the course server only.
export function articleCoverUrl(path) {
  if (!path) return ''
  try {
    const { pathname } = new URL(path, window.location.origin)
    return pathname.startsWith('/uploads/') ? baseURL + pathname : ''
  } catch {
    return ''
  }
}

// Edits require a cover file, even if the image is unchanged.
export async function getArticleCover(path) {
  const url = articleCoverUrl(path)
  if (!url) throw new Error('Invalid cover image URL.')
  const { data } = await axios.get(url, {
    responseType: 'blob',
    timeout: 12000
  })
  return new File([data], url.split('/').pop(), { type: data.type })
}
