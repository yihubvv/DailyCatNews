import request from '@/utils/request'

export const getChannelListService = () => request.get('/my/cate/list')

export const addChannelService = ({ cate_name, cate_alias }) =>
  request.post('/my/cate/add', { cate_name, cate_alias })

export const editChannelService = ({ id, cate_name, cate_alias }) =>
  request.put('/my/cate/info', { id, cate_name, cate_alias })

export const deleteChannelService = (id) =>
  request.delete('/my/cate/del', { params: { id } })

export const getArticleListService = (params) =>
  request.get('/my/article/list', { params })
