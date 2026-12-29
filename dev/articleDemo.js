import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const coverPath = '/uploads/cover.jpg'
const token = 'dailycatnews-local-demo'
const user = { id: 1, username: 'catdemo', nickname: '小橘（本地演示）' }
const categories = [
  { id: 1, cate_name: '猫咪日常', cate_alias: 'cats' },
  { id: 2, cate_name: '数码科技', cate_alias: 'tech' },
  { id: 3, cate_name: '城市新闻', cate_alias: 'city' }
]

function sampleArticles() {
  // prettier-ignore
  const stories = [
    [1, '小橘的窗边观察日记', '小橘每天早上都来窗边报到。', '今天它看见两只麻雀，还和自己的倒影打了招呼。'],
    [2, '用手机拍清跑动中的小猫', '试试连拍模式。', '选一扇光线充足的窗户，蹲下身，等小猫自然跑过。'],
    [3, '周末领养日将在滨河公园举行', '本周六上午十点，公园南门见。', '现场有志愿者介绍每只猫的性格和生活习惯。'],
    [1, '一只纸箱的三种玩法', '快递盒成了小橘的新玩具。', '拆掉胶带后，它可以变成小屋、隧道和捉迷藏的据点。'],
    [3, '社区图书馆新增自然观察角', '新书架上有四十册动物图鉴。', '读者还可以把自己的观察笔记贴在留言板上。'],
    [2, '把旧平板变成家庭相框', '挑出十张最喜欢的照片。', '打开相册的幻灯片模式，再调低屏幕亮度就可以了。'],
    [1, '小猫为什么爱坐在键盘上', '刚打开电脑，小橘就跳上了书桌。', '我在旁边铺了一条软毯，现在它也有自己的座位了。'],
    [2, '给照片加上好找的标签', '给旅行照片标上地点和日期。', '下次只要搜索城市名，就能找到整趟旅程的回忆。'],
    [3, '夜市开设旧物交换摊位', '每周五傍晚可以来交换闲置物品。', '首场活动最受欢迎的是旧书、玩具和小花盆。'],
    [1, '阳光下的午睡时间', '午后两点，阳光刚好落在沙发上。', '小橘把尾巴绕在身边，睡得连门铃都没有听见。'],
    [3, '春日摄影展开放投稿', '社区展厅开始征集春天的照片。', '每人可以提交三张作品，附上一段拍摄故事。']
  ]
  return stories.map(([cate_id, title, lead, body], i) => ({
    id: stories.length - i,
    cate_id,
    cate_name: categories.find((c) => c.id === cate_id).cate_name,
    title,
    content: `<p><strong>${lead}</strong></p><p>${body}</p>`,
    pub_date: `2026-04-${25 - i}T10:00:00`,
    state: i % 3 === 1 ? '草稿' : '已发布',
    cover_img: coverPath
  }))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 6 * 1024 * 1024) return null
    chunks.push(chunk)
  }
  return new Request('http://localhost/', {
    method: req.method,
    headers: { 'content-type': req.headers['content-type'] },
    body: Buffer.concat(chunks)
  })
}

function createHandler(cover) {
  const images = new Map([[coverPath, { type: 'image/jpeg', bytes: cover }]])
  const articles = sampleArticles()
  let nextId = articles.length + 1

  return async (req, res) => {
    const send = (data, extra) =>
      res.end(JSON.stringify({ code: 0, data, ...extra }))
    const fail = (message, code = 1) =>
      res.end(JSON.stringify({ code, message }))
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      const { origin, host, authorization } = req.headers
      if (origin && new URL(origin).host !== host)
        return fail('请从当前站点访问')
      const { pathname, searchParams: query } = new URL(
        req.url,
        'http://localhost'
      )
      const route = req.method + ' ' + pathname
      if (req.method === 'GET' && images.has(pathname)) {
        const image = images.get(pathname)
        res.setHeader('Content-Type', image.type)
        return res.end(image.bytes)
      }
      if (route === 'POST /api/login') {
        const body = await readBody(req)
        if (!body) return fail('请求过大')
        const { username, password } = await body.json()
        if (username !== user.username || password !== 'demo123') {
          return fail('本地演示请使用 catdemo 和 demo123')
        }
        return send(null, { token })
      }
      if (pathname.startsWith('/my/') && authorization !== token) {
        return fail('请先登录演示账号', 401)
      }
      if (route === 'GET /my/userinfo') return send(user)
      if (route === 'GET /my/cate/list') return send(categories)
      if (route === 'GET /my/article/list') {
        const category = Number(query.get('cate_id'))
        const state = query.get('state')
        const items = articles.filter(
          (a) =>
            (!category || a.cate_id === category) &&
            (!state || a.state === state)
        )
        const size = Math.max(1, Number(query.get('pagesize')) || 3)
        const start = (Math.max(1, Number(query.get('pagenum'))) - 1) * size
        return send(items.slice(start, start + size), {
          total: items.length
        })
      }
      if (
        route === 'GET /my/article/info' ||
        route === 'DELETE /my/article/info'
      ) {
        const index = articles.findIndex(
          (a) => a.id === Number(query.get('id'))
        )
        if (index < 0) return fail('文章不存在')
        if (req.method === 'GET') return send(articles[index])
        const [removed] = articles.splice(index, 1)
        if (removed.cover_img !== coverPath) images.delete(removed.cover_img)
        return send(null)
      }
      if (
        route === 'POST /my/article/add' ||
        route === 'PUT /my/article/info'
      ) {
        const body = await readBody(req)
        if (!body) return fail('提交的数据过大')
        const form = await body.formData()
        const { title, content, state, cate_id, cover_img } =
          Object.fromEntries(form)
        const category = categories.find((c) => c.id === Number(cate_id))
        if (
          !title ||
          !content ||
          !category ||
          !['草稿', '已发布'].includes(state)
        ) {
          return fail('请填写完整的文章信息')
        }
        const adding = req.method === 'POST'
        const article = adding
          ? { id: nextId++, pub_date: new Date().toISOString() }
          : articles.find((a) => a.id === Number(form.get('id')))
        if (!article) return fail('文章不存在')
        if (cover_img) {
          if (
            !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
              cover_img.type
            ) ||
            !cover_img.size ||
            cover_img.size > 5 * 1024 * 1024
          ) {
            return fail('请选择不超过 5 MB 的 JPG、PNG、WebP 或 GIF 图片')
          }
          const bytes = Buffer.from(await cover_img.arrayBuffer())
          if (article.cover_img !== coverPath) images.delete(article.cover_img)
          const ext = cover_img.type.slice(6).replace('jpeg', 'jpg')
          article.cover_img = `/uploads/${article.id}.${ext}`
          images.set(article.cover_img, { type: cover_img.type, bytes })
        }
        if (!article.cover_img) return fail('请选择文章封面')
        Object.assign(article, {
          title,
          content,
          state,
          cate_id: category.id,
          cate_name: category.cate_name
        })
        if (adding) articles.unshift(article)
        return send({ id: article.id })
      }
      return fail('本地演示仅支持文章管理')
    } catch {
      return fail('请求格式错误')
    }
  }
}

// Local demo only. Restarting the development server restores the sample data.
export function articleDemo() {
  return {
    name: 'dailycatnews-article-demo',
    apply: 'serve',
    configureServer(server) {
      const cover = readFileSync(
        resolve(server.config.root, 'src/assets/login_bg.jpg')
      )
      server.middlewares.use('/course-api', createHandler(cover))
    }
  }
}
