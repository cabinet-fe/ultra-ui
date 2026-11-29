<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 为选值数组，确定后才回写</h3>
      <UMultiSelect v-model="picked" :options="cities" placeholder="选择城市" />
      <p class="tip">当前值：{{ picked.join('、') || '空' }}</p>
    </section>

    <section>
      <h3>max 限制选择数，visibilityLimit 控制触发器折叠</h3>
      <UMultiSelect v-model="picked" :options="cities" :visibility-limit="2" />
      <UMultiSelect v-model="limited" :options="cities" :max="2" />
      <p class="tip">达到 max 后未勾选项自动置灰；超出 visibilityLimit 折叠为 “+N”。</p>
    </section>

    <section>
      <h3>远程搜索 · options 传函数（自动开启搜索）</h3>
      <UMultiSelect v-model="remote" :options="searchCities" placeholder="输入城市名" />
    </section>

    <section>
      <h3>禁用 / 只读</h3>
      <UMultiSelect v-model="picked" :options="cities" disabled />
      <UMultiSelect :model-value="['beijing', 'shanghai']" :options="cities" readonly />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UMultiSelect } from '@veltra/mobile'
import { shallowRef } from 'vue'

const cities = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' },
  { label: '广州', value: 'guangzhou' },
  { label: '深圳', value: 'shenzhen' },
  { label: '杭州', value: 'hangzhou' },
  { label: '成都', value: 'chengdu' }
]

const picked = shallowRef<string[]>(['beijing'])
const limited = shallowRef<string[]>([])
const remote = shallowRef<string[]>([])

/** 远程搜索：返回 Promise 即自动启用搜索框 */
function searchCities(qs: string) {
  return Promise.resolve(cities.filter((city) => city.label.includes(qs)))
}
</script>
