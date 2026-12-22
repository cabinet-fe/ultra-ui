<template>
  <div :class="[cls.e('code-block'), bem.is('wrapped', wrapped), bem.is('collapsed', isCollapsed)]">
    <div :class="cls.e('code-header')">
      <div :class="cls.e('code-meta')">
        <Code :class="cls.e('code-lang-icon')" />
        <span :class="cls.e('code-lang')">{{ lang || 'code' }}</span>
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
        <button
          type="button"
          :class="[cls.e('code-copy'), bem.is('copied', copied)]"
          :title="copied ? '已复制' : '复制代码'"
          :aria-label="copied ? '已复制' : '复制代码'"
          @click="copy(code)"
        >
          <Transition name="u-ai-md-pop" mode="out-in">
            <CircleCheck v-if="copied" :class="cls.e('code-copy-icon')" />
            <Copy v-else :class="cls.e('code-copy-icon')" />
          </Transition>
        </button>
      </div>
    </div>
    <div :class="cls.e('code-body')">
      <pre :class="cls.e('code-pre')"><code>{{ code }}</code></pre>
      <button
        v-if="isCollapsed"
        type="button"
        :class="cls.e('code-expand')"
        @click="collapsed = false"
      >
        展开剩余 {{ lineCount }} 行
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ArrowDown, ArrowUp, CircleCheck, Code, Copy, Wrap } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, ref } from 'vue'

import { useCopyFeedback } from '../use-copy-feedback'

defineOptions({ name: 'AiMdCodeBlock' })

const COLLAPSE_LINE_THRESHOLD = 18

const { code, lang = '' } = defineProps<{ code: string; lang?: string }>()

const cls = bem('ai-md')
const { copied, copy } = useCopyFeedback()

const wrapped = ref(false)
const collapsed = ref(false)

const lineCount = computed(() => {
  const normalized = code.replace(/\r?\n$/, '')
  return normalized ? normalized.split('\n').length : 0
})

const canCollapse = computed(() => lineCount.value >= COLLAPSE_LINE_THRESHOLD)
const isCollapsed = computed(() => canCollapse.value && collapsed.value)
</script>
