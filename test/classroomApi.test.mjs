/* eslint-env es2021 */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { Readable } from 'node:stream'
import test from 'node:test'
import { classroomApi } from '../dev/classroomApi.js'

const api = 'https://big-event-vue-api-t.itheima.net'
let handle
classroomApi().configureServer({
  middlewares: {
    use(path, handler) {
      assert.equal(path, '/course-api')
      handle = handler
    }
  }
})

async function send(method, url, body, headers = {}) {
  const req = Readable.from(body ? [body] : [])
  Object.assign(req, {
    method,
    url,
    headers: { authorization: 'test', ...headers }
  })
  const result = {}
  await handle(req, {
    writeHead(status, headers) {
      Object.assign(result, { status, headers })
    },
    end(data) {
      result.body = data
    }
  })
  return result
}

test('article creation and editing preserve the multipart boundary and binary cover', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () =>
    Response.json({ code: 0 })
  )
  const form = new FormData()
  form.set('title', 'Ginger’s daily routine')
  form.set(
    'cover_img',
    new Blob([Uint8Array.of(0, 255, 128)], { type: 'image/png' }),
    'cat.png'
  )
  const input = new Request(api, { method: 'POST', body: form })
  const type = input.headers.get('content-type')
  const bytes = Buffer.from(await input.arrayBuffer())
  for (const [method, path] of [
    ['POST', '/my/article/add'],
    ['PUT', '/my/article/info']
  ]) {
    const result = await send(method, path, bytes, { 'content-type': type })
    assert.equal(result.status, 200)
    const [url, init] = fetch.mock.calls.at(-1).arguments
    assert.equal(url, api + path)
    assert.equal(init.method, method)
    assert.equal(init.headers.Authorization, 'test')
    assert.equal(init.headers['Content-Type'], type)
    assert.deepEqual(init.body, bytes)
  }
})

test('article details and deletion require a session and forward the requested id', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () =>
    Response.json({ code: 0 })
  )
  const path = '/my/article/info?id=17'
  for (const method of ['GET', 'DELETE']) {
    assert.equal(
      (await send(method, path, null, { authorization: '' })).status,
      401
    )
    assert.equal((await send(method, path)).status, 200)
    const [url, init] = fetch.mock.calls.at(-1).arguments
    assert.equal(url, api + path)
    assert.equal(init.method, method)
    assert.equal(init.headers.Authorization, 'test')
    assert.equal(init.body, undefined)
  }
  assert.equal(fetch.mock.callCount(), 2)
})

test('rejects invalid or oversized uploads before contacting the service', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => Response.error())
  const path = '/my/article/add'
  const headers = { 'content-type': 'multipart/form-data; boundary=cat' }
  const missingBoundary = { 'content-type': 'multipart/form-data' }
  const large = Buffer.alloc(6 * 1024 * 1024 + 1)
  assert.equal((await send('POST', path, null, missingBoundary)).status, 415)
  assert.equal((await send('POST', path, large, headers)).status, 413)
  assert.equal((await send('POST', '/my/cate/add', null, headers)).status, 415)
  assert.equal((await send('DELETE', '/uploads/cat.png')).status, 404)
  assert.equal(fetch.mock.callCount(), 0)
})

test('covers are fetched without credentials and only served as raster images', async (t) => {
  const image = Buffer.from([137, 80, 78, 71])
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    () => new Response(image, { headers: { 'Content-Type': 'image/png' } })
  )
  const path = '/uploads/cat.png'
  const result = await send('GET', path)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, api + path)
  assert.equal(init.headers.Authorization, undefined)
  assert.equal(result.headers['Content-Type'], 'image/png')
  assert.deepEqual(result.body, image)
  fetch.mock.mockImplementation(
    () =>
      new Response('<svg/>', { headers: { 'Content-Type': 'image/svg+xml' } })
  )
  assert.equal((await send('GET', path)).status, 502)
})
