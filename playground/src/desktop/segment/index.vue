<template>
  <div class="demo">
    <section>
      <h3>基础用法 · items 驱动分段单选</h3>
      <u-segment v-model="period" :items="periods" />
      <p class="tip">当前值：{{ period }}</p>
    </section>

    <section>
      <h3>size / block · 尺寸与撑满容器</h3>
      <div class="stack">
        <div class="row">
          <u-segment v-model="period" :items="periods" size="small" />
          <u-segment v-model="period" :items="periods" size="large" />
        </div>
        <u-segment v-model="period" :items="periods" block style="max-width: 480px" />
      </div>
    </section>

    <section>
      <h3>disabled / disabledItem · 整组与单项禁用</h3>
      <div class="stack">
        <u-segment v-model="period" :items="periods" disabled />
        <u-segment v-model="period" :items="periods" :disabled-item="(i) => i.value === 'year'" />
      </div>
      <p class="tip">disabled 整组不可点；disabled-item 精确到单项，被禁项仍然渲染但点不动。</p>
    </section>

    <section>
      <h3>#item 插槽 · 自定义每段内容，active 标识选中</h3>
      <u-segment v-model="period" :items="periods">
        <template #item="{ item, active }">
          <span :style="{ fontWeight: active ? 600 : 400 }"
            >{{ item.label }}{{ active ? ' ✓' : '' }}</span
          >
        </template>
      </u-segment>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { USegment } from '@veltra/desktop'
import { shallowRef } from 'vue'

const periods = [
  { label: '按日', value: 'day' },
  { label: '按周', value: 'week' },
  { label: '按月', value: 'month' },
  { label: '按年', value: 'year' }
]

const period = shallowRef('month')
</script>
