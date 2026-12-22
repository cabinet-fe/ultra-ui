<template>
  <div :class="[cls.e('code-block'), bem.is('wrapped', wrapped), bem.is('collapsed', isCollapsed)]">
    <div :class="cls.e('code-header')">
      <div :class="cls.e('code-meta')">
        <Code :class="cls.e('code-lang-icon')" />
        <span :class="cls.e('code-lang')">{{ lang || 'code' }}</span>
        <span v-if="metaLabel" :class="cls.e('code-title')" :title="metaLabel">
          {{ metaLabel }}
        </span>
        <span v-if="lineCount >= 2" :class="cls.e('code-lines')">{{ lineCount }} 行</span>
      </div>
      <div :class="cls.e('code-actions')">
        <button
          type="button"
          :class="[cls.e('code-action'), bem.is('active', wrapped)]"
          :title="wrapped ? '取消自动换行' : '自动换行'"
          :aria-label="wrapped ? '取消自动换行' : '自动换行'"
          :aria-pressed="wrapped"
          @click="wrapped = !wrapped"
        >
          <Wrap :class="cls.e('action-icon')" />
        </button>
        <button
          v-if="canCollapse"
          type="button"
          :class="cls.e('code-action')"
          :title="isCollapsed ? '展开代码' : '折叠代码'"
          :aria-label="isCollapsed ? '展开代码' : '折叠代码'"
          :aria-expanded="!isCollapsed"
          @click="collapsed = !collapsed"
        >
          <ArrowDown v-if="isCollapsed" :class="cls.e('action-icon')" />
          <ArrowUp v-else :class="cls.e('action-icon')" />
        </button>
        <MdCopyBtn
          :get-text="() => code"
          label="复制代码"
          :copy-toast="copyToast"
          :button-class="cls.e('code-copy')"
        />
      </div>
    </div>
    <div :class="cls.e('code-body')">
      <pre :class="cls.e('code-pre')"><code
        v-if="trustedHtml !== null"
        v-html="trustedHtml"
      /><code v-else-if="customVNode !== null"><HighlightedView /></code><code v-else>{{ code }}</code></pre>
      <button
        v-if="isCollapsed"
        type="button"
        :class="cls.e('code-expand')"
        @click="collapsed = false"
      >
        展开全部 {{ lineCount }} 行
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ArrowDown, ArrowUp, Code, Wrap } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, ref, type VNodeChild } from 'vue'

import type { AiMarkdownOptions } from '../../../../types/ai-markdown'
import { isTrustedHtml } from '../renderers'
import MdCopyBtn from './md-copy-btn.vue'

defineOptions({ name: 'AiMdCodeBlock' })

const COLLAPSE_LINE_THRESHOLD = 18

const {
  code,
  lang = '',
  meta = '',
  title = '',
  highlightCode,
  copyToast = false
} = defineProps<{
  code: string
  lang?: string
  meta?: string
  title?: string
  highlightCode?: AiMarkdownOptions['highlightCode']
  copyToast?: boolean
}>()

const cls = bem('ai-md')
const wrapped = ref(false)
const collapsed = ref(false)

const metaLabel = computed(() => title || meta)

/** 单次 charCodeAt(10) 扫描统计行数，零字符串切片与数组分配 */
const lineCount = computed(() => {
  let end = code.length
  if (end > 0 && code.charCodeAt(end - 1) === 10) {
    end--
    if (end > 0 && code.charCodeAt(end - 1) === 13) end--
  }
  if (end === 0) return 0
  let lines = 1
  for (let i = 0; i < end; i++) {
    if (code.charCodeAt(i) === 10) lines++
  }
  return lines
})

const canCollapse = computed(() => lineCount.value >= COLLAPSE_LINE_THRESHOLD)
const isCollapsed = computed(() => canCollapse.value && collapsed.value)

const highlighted = computed(() => highlightCode?.(code, lang, meta) ?? null)

const trustedHtml = computed(() =>
  isTrustedHtml(highlighted.value) ? highlighted.value.html : null
)

const customVNode = computed<VNodeChild | null>(() => {
  const val = highlighted.value
  if (val === null || val === undefined || isTrustedHtml(val)) return null
  return val
})

const HighlightedView = () => customVNode.value
</script>
