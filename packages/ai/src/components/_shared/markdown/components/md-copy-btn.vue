<template>
  <button
    type="button"
    :class="[buttonClass, bem.is('copied', copied)]"
    :title="copied ? copiedLabel : label"
    :aria-label="copied ? copiedLabel : label"
    @click="copy(getText())"
  >
    <Transition name="u-ai-md-pop" mode="out-in">
      <CircleCheck v-if="copied" :class="cls.e('action-icon')" />
      <Copy v-else :class="cls.e('action-icon')" />
    </Transition>
  </button>
</template>

<script lang="ts" setup>
import { CircleCheck, Copy } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

import { useCopyFeedback } from '../../use-copy-feedback'

defineOptions({ name: 'AiMdCopyBtn' })

const {
  getText,
  label = '复制',
  copiedLabel = '已复制',
  copyToast = false,
  buttonClass
} = defineProps<{
  getText: () => string
  label?: string
  copiedLabel?: string
  copyToast?: boolean
  buttonClass: string
}>()

const cls = bem('ai-md')
const { copied, copy } = useCopyFeedback(() => ({ toast: copyToast }))
</script>
