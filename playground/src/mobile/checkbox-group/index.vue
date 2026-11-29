<template>
  <div class="demo">
    <section>
      <h3>基础用法 · items + v-model 数组</h3>
      <UCheckboxGroup v-model="channels" :items="options" />
      <p class="tip">当前值：{{ channels.join('、') || '空' }}</p>
    </section>

    <section>
      <h3>自定义字段与行间分隔线</h3>
      <UCheckboxGroup v-model="ids" :items="fruits" value-key="id" label-key="name" divider />
    </section>

    <section>
      <h3>readonly 渲染为标签，disabled 拦截点击</h3>
      <UCheckboxGroup :model-value="['sms']" :items="options" readonly />
      <UCheckboxGroup :model-value="['sms']" :items="options" disabled />
      <p class="tip">readonly 且值为空时整块渲染为 “-”，不会保留空行。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCheckboxGroup } from '@veltra/mobile'
import { shallowRef } from 'vue'

const options = [
  { label: '站内信', value: 'inbox' },
  { label: '短信', value: 'sms' },
  { label: '邮件', value: 'email' }
]

const fruits = [
  { name: '苹果', id: 1 },
  { name: '香蕉', id: 2 },
  { name: '樱桃', id: 3 }
]

const channels = shallowRef<string[]>(['inbox'])
const ids = shallowRef<number[]>([1])
</script>
