<template>
  <div class="demo">
    <section>
      <h3>基础用法 · items + v-model</h3>
      <URadioGroup v-model="picked" :items="items" />
      <p class="tip">当前值：{{ picked }}</p>
    </section>

    <section>
      <h3>自定义字段与分隔线</h3>
      <URadioGroup v-model="city" :items="cities" value-key="id" label-key="name" divider />
    </section>

    <section>
      <h3>disabledItem 只禁用个别项</h3>
      <URadioGroup v-model="picked" :items="items" :disabled-item="(item) => item.value === 'b'" />
      <p class="tip">整体禁用用 disabled，只读用 readonly（只读渲染为文本）。</p>
    </section>

    <section>
      <h3>change 回传完整选项对象</h3>
      <URadioGroup v-model="picked" :items="items" @change="last = $event" />
      <p class="tip">最近选择：{{ last?.label ?? '无' }}</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { URadioGroup } from '@veltra/mobile'
import { shallowRef } from 'vue'

const items = [
  { label: '快递', value: 'a' },
  { label: '自提', value: 'b' },
  { label: '配送', value: 'c' }
]

const cities = [
  { name: '北京', id: 1 },
  { name: '上海', id: 2 },
  { name: '深圳', id: 3 }
]

const picked = shallowRef('a')
const city = shallowRef<number>(2)
const last = shallowRef<{ label: string }>()
</script>
