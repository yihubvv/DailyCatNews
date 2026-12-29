<script>
import { h } from 'vue'

const formats = new Set(
  'p br h2 h3 h4 h5 h6 strong b em i u s strike blockquote ol ul li span div'.split(
    ' '
  )
)

function renderNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    // Quill exports every space as a nonbreaking space. Restore word wrapping.
    return node.data.replaceAll('\u00a0', ' ')
  }

  // Keep the article title as the only h1, including when pasting headings.
  const tag = node.localName === 'h1' ? 'h2' : node.localName
  if (!formats.has(tag) && tag !== 'a') return null
  const children = Array.from(node.childNodes, renderNode)
  if (tag !== 'a') return h(tag, children)

  const href = node.getAttribute('href')?.trim()
  if (!/^(https?:\/\/|mailto:|tel:|sms:)/i.test(href))
    return h('span', children)
  return h(
    'a',
    { href, target: '_blank', rel: 'noopener noreferrer' },
    children
  )
}

export default {
  props: { content: { type: String, default: '' } },
  setup(props) {
    return () => {
      // Parse in an inert template. Rebuild only the editor's supported formats.
      const template = document.createElement('template')
      template.innerHTML = props.content
      return h(
        'div',
        { class: 'article-body' },
        Array.from(template.content.childNodes, renderNode)
      )
    }
  }
}
</script>

<style scoped>
.article-body {
  color: var(--cat-ink);
  font: clamp(18px, 1.65vw, 20px) / 1.7 Georgia, 'Times New Roman', serif;
  overflow-wrap: anywhere;
}
:is(h2, h3, h4, h5, h6) {
  margin: 1.5em 0 0.6em;
  line-height: 1.24;
}
p,
ol,
ul {
  margin: 0 0 1em;
}
ol,
ul {
  padding-left: 1.5em;
}
li::marker {
  color: #b44a06;
}
blockquote {
  margin: 1.35em 0;
  padding-left: 1em;
  border-left: 4px solid var(--cat-fur);
  font-size: 1.14em;
  font-style: italic;
  line-height: 1.5;
}
a {
  color: #a84104;
  text-underline-offset: 0.16em;
}
a:hover,
a:focus-visible {
  color: var(--cat-ink);
}
.article-body > :first-child {
  margin-top: 0;
}
.article-body > :last-child {
  margin-bottom: 0;
}
</style>
