<template>
  <div v-if="display" :class="cls.e('math-block')">
    <span :class="cls.e('math-badge')" aria-hidden="true">LaTeX</span>
    <button
      type="button"
      :class="[cls.e('math-copy'), bem.is('copied', copied)]"
      :title="copied ? '已复制' : '复制公式'"
      :aria-label="copied ? '已复制' : '复制公式'"
      @click="copy(value)"
    >
      <Transition name="u-ai-md-pop" mode="out-in">
        <CircleCheck v-if="copied" :class="cls.e('action-icon')" />
        <Copy v-else :class="cls.e('action-icon')" />
      </Transition>
    </button>
    <div :class="cls.e('math-scroll')">
      <pre :class="cls.e('math-code')"><code>{{ value }}</code></pre>
    </div>
  </div>
  <code v-else :class="cls.e('math-inline')">{{ value }}</code>
</template>

<script lang="ts" setup>
import { CircleCheck, Copy } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

import { useCopyFeedback } from '../use-copy-feedback'

defineOptions({ name: 'AiMdMath' })

const { value, display = false } = defineProps<{ value: string; display?: boolean }>()

const cls = bem('ai-md')
const { copied, copy } = useCopyFeedback()
</script>
