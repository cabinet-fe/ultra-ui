<template>
  <div
    :class="[
      cls.e('table-card'),
      bem.is('scroll-left', canScrollLeft),
      bem.is('scroll-right', canScrollRight)
    ]"
  >
    <div :class="cls.e('table-tools')">
      <MdCopyBtn
        :get-text="toMarkdown"
        label="复制 Markdown 表格"
        :copy-toast="copyToast"
        :button-class="cls.e('table-copy')"
      />
    </div>
    <div ref="wrapRef" :class="cls.e('table-wrap')" @scroll.passive="updateScrollState">
      <slot />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import MdCopyBtn from './md-copy-btn.vue'

defineOptions({ name: 'AiMdTable' })

const { toMarkdown, copyToast = false } = defineProps<{
  toMarkdown: () => string
  copyToast?: boolean
}>()

const cls = bem('ai-md')
const wrapRef = useTemplateRef<HTMLElement>('wrapRef')

const canScrollLeft = ref(false)
const canScrollRight = ref(false)

let resizeObserver: ResizeObserver | undefined

const updateScrollState = () => {
  const el = wrapRef.value
  if (!el) return
  canScrollLeft.value = el.scrollLeft > 1
  canScrollRight.value = el.scrollWidth - el.clientWidth - el.scrollLeft > 1
}

onMounted(() => {
  updateScrollState()
  const el = wrapRef.value
  if (!el || typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(updateScrollState)
  resizeObserver.observe(el)
  // 监听内部 table 尺寸变化，覆盖流式追加列/单元格导致的溢出
  const table = el.querySelector('table')
  if (table) resizeObserver.observe(table)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = undefined
})
</script>
