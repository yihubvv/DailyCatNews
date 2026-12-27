import { Buffer } from 'node:buffer'

// Only the listed classroom endpoints are available through the local Vite server.
const routes = new Set([
  'POST /api/login',
  'POST /api/reg',
  'GET /my/userinfo',
  'PUT /my/userinfo',
  'PATCH /my/update/avatar',
  'PATCH /my/updatepwd',
  'GET /my/cate/list',
  'POST /my/cate/add',
  'PUT /my/cate/info',
  'DELETE /my/cate/del',
  'GET /my/article/list'
])

async function handleRequest(req, res) {
  const respond = (status, data) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    })
    res.end(JSON.stringify(data))
  }
  const fail = (status, message) => respond(status, { code: status, message })
  try {
    const origin = req.headers.origin
    if (origin && new URL(origin).host !== req.headers.host) {
      return fail(403, '请从当前站点访问')
    }

    const { pathname, search } = new URL(req.url, 'http://localhost')
    if (!routes.has(req.method + ' ' + pathname)) {
      return fail(404, '接口不存在')
    }
    const headers = { Accept: 'application/json' }
    if (pathname.startsWith('/my/')) {
      if (!req.headers.authorization) return fail(401, '请先登录')
      headers.Authorization = req.headers.authorization
    }

    let body
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      if (!req.headers['content-type']?.startsWith('application/json')) {
        return fail(415, '请求格式错误')
      }
      let size = 0
      const chunks = []
      for await (const chunk of req) {
        size += chunk.length
        if (size > 512 * 1024) return fail(413, '提交的数据过大')
        chunks.push(chunk)
      }
      body = Buffer.concat(chunks)
      headers['Content-Type'] = 'application/json'
    }

    const response = await fetch(
      'https://big-event-vue-api-t.itheima.net' + pathname + search,
      {
        method: req.method,
        headers,
        body,
        redirect: 'error',
        signal: AbortSignal.timeout(12000)
      }
    )
    if (!response.headers.get('content-type')?.includes('application/json')) {
      return fail(502, '课程接口暂时不可用')
    }
    respond(response.status, await response.json())
  } catch {
    fail(502, '无法连接课程接口，请稍后重试')
  }
}

export function classroomApi() {
  return {
    name: 'dailycatnews-classroom-api',
    configureServer(server) {
      server.middlewares.use('/course-api', handleRequest)
    }
  }
}
