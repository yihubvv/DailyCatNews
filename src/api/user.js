import request from '@/utils/request'

export const userRegisterService = ({ username, password, repassword }) =>
  request.post(
    '/api/reg',
    { username, password, repassword },
    { skipAuth: true }
  )

export const userLoginService = ({ username, password }) =>
  request.post('/api/login', { username, password }, { skipAuth: true })
