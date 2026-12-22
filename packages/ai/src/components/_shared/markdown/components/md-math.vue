<template>
  <div :class="cls.e('math-block')">
    <span :class="cls.e('math-badge')" aria-hidden="true">LaTeX</span>
    <MdCopyBtn
      :get-text="() => value"
      label="复制公式"
      :copy-toast="copyToast"
      :button-class="cls.e('math-copy')"
    />
    <div :class="cls.e('math-scroll')">
      <div v-if="trustedHtml !== null" :class="cls.e('math-rendered')" v-html="trustedHtml" />
      <div v-else-if="customVNode !== null" :class="cls.e('math-rendered')">
        <MathView />
      </div>
      <pre v-else :class="cls.e('math-code')"><code>{{ value }}</code></pre>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { computed, type VNodeChild } from 'vue'

import type { AiMarkdownOptions } from '../../../../types/ai-markdown'
import { isTrustedHtml } from '../renderers'
import MdCopyBtn from './md-copy-btn.vue'

defineOptions({ name: 'AiMdMath' })

const {
  value,
  renderMath,
  copyToast = false
} = defineProps<{
  value: string
  renderMath?: AiMarkdownOptions['renderMath']
  copyToast?: boolean
}>()

const cls = bem('ai-md')

const rendered = computed(() => renderMath?.(value, true) ?? null)

const trustedHtml = computed(() => (isTrustedHtml(rendered.value) ? rendered.value.html : null))

const customVNode = computed<VNodeChild | null>(() => {
  const val = rendered.value
  if (val === null || val === undefined || isTrustedHtml(val)) return null
  return val
})

const MathView = () => customVNode.value
</script>
