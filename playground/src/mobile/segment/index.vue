<template>
  <div class="demo">
    <section>
      <h3>基础用法 · items + v-model</h3>
      <USegment v-model="period" :items="items" block />
      <p class="tip">当前值：{{ period }}</p>
    </section>

    <section>
      <h3>尺寸</h3>
      <div class="stack">
        <USegment v-model="period" :items="items" size="small" />
        <USegment v-model="period" :items="items" />
        <USegment v-model="period" :items="items" size="large" />
      </div>
    </section>

    <section>
      <h3>disabledItem 与整组 disabled</h3>
      <USegment
        v-model="period"
        :items="items"
        block
        :disabled-item="(item) => item.value === 'monthly'"
      />
      <USegment v-model="period" :items="items" block disabled />
    </section>

    <section>
      <h3>#item 插槽自定义标签</h3>
      <USegment v-model="period" :items="items" block>
        <template #item="{ item, active }">
          <span :style="{ fontWeight: active ? 600 : 400 }">{{ item.label }}</span>
        </template>
      </USegment>
      <p class="tip">readonly 时整块渲染为当前项文本，不保留分段外观。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { USegment } from '@veltra/mobile'
import { shallowRef } from 'vue'

const items = [
  { label: '按日', value: 'daily' },
  { label: '按周', value: 'weekly' },
  { label: '按月', value: 'monthly' },
  { label: '按年', value: 'yearly' }
]

const period = shallowRef('daily')
</script>
