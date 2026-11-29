<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 图片出缩略图，非图片出扩展名 + 大小卡片</h3>
      <UAiAttachments :items="items" />
      <p class="tip">items 为空数组时组件不渲染任何 DOM。</p>
    </section>

    <section>
      <h3>size · 气泡展示态（default）与输入区紧凑态（compact）</h3>
      <div class="stack">
        <UAiAttachments :items="items" size="default" />
        <UAiAttachments :items="items" size="compact" />
      </div>
    </section>

    <section>
      <h3>removable · 移除需自己改数据源，组件不受控</h3>
      <UAiAttachments :items="removable" size="compact" removable @remove="onRemove" />
      <p class="tip">remove 回传 (index, item)，splice 掉即可；不移除则按钮点了也没变化。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatAttachment, UAiAttachments } from '@veltra/ai'
import { ref } from 'vue'

import { createSampleAttachments } from '../demo-attachments'

const items: ChatAttachment[] = createSampleAttachments()
const removable = ref<ChatAttachment[]>(createSampleAttachments())

const onRemove = (index: number) => removable.value.splice(index, 1)
</script>
