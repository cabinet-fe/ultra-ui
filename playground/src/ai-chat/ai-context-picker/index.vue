<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 「+」触发器，面板含本地上传与自定义 items</h3>
      <div class="row">
        <UAiContextPicker
          :items="items"
          @select="picked = `上下文：${$event.label}`"
          @pick-files="picked = `文件：${$event.map((f) => f.name).join('、')}`"
        />
        <span class="hint">{{ picked ? `已选 ${picked}` : '点击 + 展开面板' }}</span>
      </div>
      <p class="tip">
        select 只给业务信号，选择本地文件走 pick-files（回传原始 File[]，可直连 UAiComposer 的
        addFiles）。
      </p>
    </section>

    <section>
      <h3>upload=false · 只要自定义条目，并用 #trigger 换触发器</h3>
      <div class="row">
        <UAiContextPicker :items="items" :upload="false">
          <template #trigger>
            <UButton size="small" plain>添加上下文</UButton>
          </template>
        </UAiContextPicker>
      </div>
    </section>

    <section>
      <h3>disabled · 条目级禁用只置灰该项，整体禁用锁死触发器</h3>
      <div class="row">
        <UAiContextPicker :items="items" />
        <UAiContextPicker :items="items" disabled />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type AiContextPickerItem, UAiContextPicker } from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { Books, Folder, Link } from '@veltra/icons/normal'
import { ref } from 'vue'

const items: AiContextPickerItem[] = [
  { key: 'docs', label: '组件文档', description: '附加 @veltra/ai 接口说明', icon: Books },
  { key: 'dir', label: '关联目录', description: 'packages/ai/src/components', icon: Folder },
  { key: 'tokens', label: '设计令牌', description: '禁用项不可点击', icon: Link, disabled: true }
]

const picked = ref('')
</script>
