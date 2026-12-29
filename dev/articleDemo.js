import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ARTICLE_DRAFT, ARTICLE_PUBLISHED } from '../src/utils/articleState.js'

const coverPath = '/uploads/cover.jpg'
const token = 'dailycatnews-local-demo'
const user = { id: 1, username: 'catdemo', nickname: 'Ginger' }
const categories = [
  { id: 1, cate_name: 'Cats', cate_alias: 'cats' },
  { id: 2, cate_name: 'Tech', cate_alias: 'tech' },
  { id: 3, cate_name: 'City', cate_alias: 'city' }
]

function sampleArticles() {
  // prettier-ignore
  const stories = [
    [1, 'Ginger’s window diary', 'Every morning, Ginger takes his seat by the window.', 'Today he spotted two sparrows and said hello to his reflection.'],
    [2, 'How to photograph a kitten in motion', 'Try burst mode on your phone.', 'Find a bright window, crouch down and wait for the kitten to run by.'],
    [3, 'Adoption day at Riverside Park', 'Meet us by the south gate at 10 a.m. on Saturday.', 'Volunteers will introduce you to the cats and tell you about their habits.'],
    [1, 'Three ways to play with a cardboard box', 'Ginger has a new toy.', 'Once the tape came off, the box became a house, a tunnel and a hiding place.'],
    [3, 'Local library opens a nature corner', 'The new shelves hold 40 animal guides.', 'Readers can pin their own wildlife notes to the bulletin board.'],
    [2, 'Turn an old tablet into a photo frame', 'Pick ten of your favorite photos.', 'Start a slideshow in your photos app and turn down the screen brightness.'],
    [1, 'Why does my cat sit on my keyboard?', 'Ginger jumped on my desk the moment I opened my laptop.', 'I put a soft blanket beside me so he could have a seat of his own.'],
    [2, 'Find your photos faster with tags', 'Tag your travel photos with the place and date.', 'Next time, search for the city to see the whole trip.'],
    [3, 'Night market opens a swap stall', 'Bring something to trade on Friday evening.', 'Books, toys and small flowerpots went fast on opening night.'],
    [1, 'A nap in the sun', 'At two in the afternoon, the sun reaches the sofa.', 'Ginger curled his tail around himself and slept through the doorbell.'],
    [3, 'Spring photo show opens for entries', 'The community gallery is looking for pictures of spring.', 'Send up to three photos and a short story about each one.']
  ]
  return stories.map(([cate_id, title, lead, body], i) => ({
    id: stories.length - i,
    cate_id,
    cate_name: categories.find((c) => c.id === cate_id).cate_name,
    title,
    content: `<p><strong>${lead}</strong></p><p>${body}</p>`,
    pub_date: `2026-04-${25 - i}T10:00:00`,
    state: i % 3 === 1 ? ARTICLE_DRAFT : ARTICLE_PUBLISHED,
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
        return fail('Please use the app on this site.')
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
        if (!body) return fail('The request is too large.')
        const { username, password } = await body.json()
        if (username !== user.username || password !== 'demo123') {
          return fail('Use catdemo and demo123 to log in to the demo.')
        }
        return send(null, { token })
      }
      if (pathname.startsWith('/my/') && authorization !== token) {
        return fail('Log in to the demo first.', 401)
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
        if (index < 0) return fail('Article not found.')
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
        if (!body) return fail('The upload is too large.')
        const form = await body.formData()
        const { title, content, state, cate_id, cover_img } =
          Object.fromEntries(form)
        const category = categories.find((c) => c.id === Number(cate_id))
        if (
          !title ||
          !content ||
          !category ||
          ![ARTICLE_DRAFT, ARTICLE_PUBLISHED].includes(state)
        ) {
          return fail('Fill in all article fields.')
        }
        const adding = req.method === 'POST'
        const article = adding
          ? { id: nextId++, pub_date: new Date().toISOString() }
          : articles.find((a) => a.id === Number(form.get('id')))
        if (!article) return fail('Article not found.')
        if (cover_img) {
          if (
            !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
              cover_img.type
            ) ||
            !cover_img.size ||
            cover_img.size > 5 * 1024 * 1024
          ) {
            return fail('Choose a JPG, PNG, WebP or GIF up to 5 MB.')
          }
          const bytes = Buffer.from(await cover_img.arrayBuffer())
          if (article.cover_img !== coverPath) images.delete(article.cover_img)
          const ext = cover_img.type.slice(6).replace('jpeg', 'jpg')
          article.cover_img = `/uploads/${article.id}.${ext}`
          images.set(article.cover_img, { type: cover_img.type, bytes })
        }
        if (!article.cover_img) return fail('Choose a cover image.')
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
      return fail('Only article editing is available in the local demo.')
    } catch {
      return fail('Invalid request format.')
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
