import { Buffer } from 'node:buffer'

const MiB = 1024 * 1024
const coverTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const multipart = /^multipart\/form-data\s*;\s*boundary=(?:"[^"]+"|[^\s;"]+)$/i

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
  'GET /my/article/list',
  'GET /my/article/info',
  'POST /my/article/add',
  'PUT /my/article/info',
  'DELETE /my/article/info'
])

async function readBytes(stream, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > limit) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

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
    const cover = req.method === 'GET' && pathname.startsWith('/uploads/')
    if (!cover && !routes.has(req.method + ' ' + pathname)) {
      return fail(404, '接口不存在')
    }
    const headers = {
      Accept: cover ? coverTypes.join(', ') : 'application/json'
    }
    if (pathname.startsWith('/my/')) {
      if (!req.headers.authorization) return fail(401, '请先登录')
      headers.Authorization = req.headers.authorization
    }

    let body
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const article = pathname.startsWith('/my/article/')
      const type = req.headers['content-type'] || ''
      const expected = article ? multipart : /^application\/json(?:\s*;|$)/i
      if (!expected.test(type)) return fail(415, '请求格式错误')
      // Forward the original boundary and bytes together, including the cover.
      headers['Content-Type'] = article ? type : 'application/json'
      body = await readBytes(req, article ? 6 * MiB : MiB / 2)
      if (!body) return fail(413, '提交的数据过大')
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
    const type = response.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase()
    if (cover) {
      if (response.status === 404) return fail(404, '封面不存在')
      if (!response.ok || !response.body || !coverTypes.includes(type)) {
        return fail(502, '封面加载失败')
      }
      const image = await readBytes(response.body, 5 * MiB)
      if (!image?.length) return fail(502, '封面过大或为空')
      res.writeHead(200, {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      })
      return res.end(image)
    }
    if (type !== 'application/json') {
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
