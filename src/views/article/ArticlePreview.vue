<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowLeft, View } from '@element-plus/icons-vue'
import { articleCoverUrl, getArticleService } from '@/api/article'
import ArticleBody from '@/components/ArticleBody.vue'
import { useUserStore } from '@/stores'
import { ARTICLE_DRAFT } from '@/utils/articleState'

const props = defineProps({
  id: Number,
  summary: Object,
  channels: Array
})
defineEmits(['close'])

const userStore = useUserStore()
const article = ref(null)
const attempt = ref(0)
const failed = ref(false)
const coverFailed = ref(false)

watch(
  [() => props.id, attempt],
  async ([id], _, onCleanup) => {
    // Leave the current story in place until the closing animation finishes.
    if (!id) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    article.value = null
    failed.value = false
    coverFailed.value = false
    try {
      const { data } = await getArticleService(id, controller.signal)
      if (controller.signal.aborted) return
      if (!data.data) failed.value = true
      else article.value = { ...props.summary, ...data.data }
    } catch {
      if (!controller.signal.aborted) failed.value = true
    }
  },
  { immediate: true }
)

const category = computed(() => {
  const { cate_id, cate_name } = article.value
  return (
    cate_name ||
    props.channels?.find((item) => Number(item.id) === Number(cate_id))
      ?.cate_name
  )
})
const author = computed(() => {
  const { author_name, author_id, nickname, username } = article.value
  const name = author_name || nickname || username
  if (name) return name
  const user = userStore.user
  if (author_id && Number(author_id) !== Number(user.id)) return ''
  return user.nickname || user.username
})
const date = computed(() => {
  const value = article.value.pub_date
  if (!value) return ''
  const day = new Date(value)
  if (Number.isNaN(day.getTime())) return ''
  return day.toLocaleDateString('en-US', { dateStyle: 'long' })
})
const cover = computed(() => articleCoverUrl(article.value.cover_img))
</script>

<template>
  <el-dialog
    :model-value="!!id"
    class="article-preview"
    modal-class="reader-layer"
    title="Article preview"
    fullscreen
    append-to-body
    destroy-on-close
    :show-close="false"
    @close="$emit('close')"
    @closed="article = null"
  >
    <template #header="{ close }">
      <div class="masthead">
        <button
          type="button"
          class="back"
          aria-label="Back to articles"
          @click="close"
        >
          <el-icon><ArrowLeft /></el-icon>
          <span>Back<span class="long-label"> to articles</span></span>
        </button>
        <img src="@/assets/dailycatnews-logo.png" alt="DailyCatNews" />
        <span class="mode">
          <el-icon><View /></el-icon>
          {{
            (article || summary)?.state === ARTICLE_DRAFT
              ? 'Draft preview'
              : 'Preview'
          }}
        </span>
      </div>
    </template>

    <el-empty v-if="failed" description="Could not load this article.">
      <el-button @click="attempt++">Try again</el-button>
    </el-empty>
    <article v-else-if="article" class="story" aria-labelledby="story-title">
      <header>
        <div v-if="category" class="category">{{ category }}</div>
        <h1 id="story-title">{{ article.title }}</h1>
        <div v-if="author || date" class="byline">
          <span v-if="author"
            >By <strong>{{ author }}</strong></span
          >
          <time v-if="date">{{ date }}</time>
        </div>
      </header>
      <img
        v-if="cover && !coverFailed"
        :src="cover"
        alt=""
        class="cover"
        @error="coverFailed = true"
      />
      <ArticleBody :content="article.content || ''" />
      <div class="end-mark" aria-hidden="true">
        <svg viewBox="0 0 32 28" width="25" height="22" fill="currentColor">
          <ellipse
            cx="11"
            cy="5"
            rx="3.3"
            ry="4.8"
            transform="rotate(-8 11 5)"
          />
          <ellipse
            cx="21"
            cy="5"
            rx="3.3"
            ry="4.8"
            transform="rotate(8 21 5)"
          />
          <ellipse
            cx="4"
            cy="12"
            rx="3.2"
            ry="4.3"
            transform="rotate(-25 4 12)"
          />
          <ellipse
            cx="28"
            cy="12"
            rx="3.2"
            ry="4.3"
            transform="rotate(25 28 12)"
          />
          <path
            d="M16 11C12 11 6 19 6 22c0 8 6 4 10 4s10 4 10-4c0-3-6-11-10-11Z"
          />
        </svg>
      </div>
    </article>
    <div
      v-else
      v-loading="true"
      class="loading"
      role="status"
      aria-label="Loading article"
    ></div>
  </el-dialog>
</template>

<style lang="scss">
.article-preview.el-dialog {
  --el-dialog-padding-primary: 0px;
  background: #fffefa;
  overscroll-behavior: contain;
  color: var(--cat-ink);

  .el-dialog__header {
    position: sticky;
    z-index: 2;
    top: 0;
    margin: 0;
    padding: 0;
    background: #fffefa;
    border-bottom: 1px solid #e6dfd4;
  }
  .el-dialog__body {
    padding: 0;
    color: inherit;
  }
  .masthead {
    max-width: 1240px;
    margin: auto;
    padding: 6px clamp(14px, 4vw, 52px);
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    img {
      width: clamp(112px, 24vw, 158px);
    }
  }
  .back,
  .mode {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-weight: 600;
    font-size: 14px;
    .el-icon {
      font-size: 18px;
    }
  }
  .back {
    justify-self: start;
    font-family: inherit;
    cursor: pointer;
    border: 0;
    background: none;
    color: inherit;
    padding: 12px 0;
    &:hover,
    &:focus-visible {
      color: #b44a06;
    }
  }
  .mode {
    justify-self: end;
    color: #995018;
  }
  .loading {
    min-height: 50vh;
  }
  .story {
    max-width: 940px;
    margin: 0 auto;
    padding: clamp(32px, 3vw, 44px) clamp(20px, 5vw, 48px) 54px;
    overflow-wrap: anywhere;
    > header {
      text-align: center;
    }
  }
  .category,
  .end-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    &::before,
    &::after {
      content: '';
      width: 36px;
      height: 2px;
      background: var(--cat-fur);
    }
  }
  .category {
    font-size: 12px;
    font-weight: 750;
    text-transform: uppercase;
    letter-spacing: 0.16em;
    color: #a84104;
  }
  h1 {
    margin: 14px auto 18px;
    font: bold clamp(34px, 5vw, 64px) / 1.08 Georgia, 'Times New Roman', serif;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }
  .byline {
    font-size: 15px;
    color: #575d6a;
    strong {
      color: var(--cat-ink);
    }
    time {
      white-space: nowrap;
    }
    span + time::before {
      content: '•';
      color: #c56318;
      margin: 0 12px;
    }
  }
  .cover {
    display: block;
    max-width: 100%;
    max-height: min(48vh, 560px);
    margin: clamp(24px, 2.5vw, 32px) auto 0;
    border-radius: 8px;
  }
  .article-body {
    max-width: 690px;
    margin: clamp(24px, 2.5vw, 32px) auto 0;
  }
  .end-mark {
    margin-top: 40px;
    color: var(--cat-fur);
    &::before,
    &::after {
      width: 64px;
      height: 1px;
      background: #e6dfd4;
    }
  }
  @media (max-width: 640px) {
    .long-label,
    .mode .el-icon {
      display: none;
    }
    .mode,
    .back,
    .byline {
      font-size: 13px;
    }
    .mode {
      text-align: right;
    }
    .back {
      gap: 4px;
    }
  }
}

.reader-layer {
  &.dialog-fade-enter-active,
  &.dialog-fade-leave-active,
  &.dialog-fade-enter-active .el-overlay-dialog,
  &.dialog-fade-leave-active .el-overlay-dialog {
    animation: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    &.dialog-fade-enter-active {
      animation: reader-in 550ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
    }
    &.dialog-fade-leave-active {
      animation: reader-in 360ms ease-in reverse both;
    }
    .story {
      animation: reader-in 600ms 70ms cubic-bezier(0.2, 0.75, 0.25, 1) backwards;
    }
  }
}
@keyframes reader-in {
  from {
    opacity: 0;
    transform: translateY(36px);
  }
}
</style>
