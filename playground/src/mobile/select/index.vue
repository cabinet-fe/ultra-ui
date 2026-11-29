<template>
  <div class="demo">
    <section>
      <h3>基础用法 · options + v-model</h3>
      <USelect v-model="city" :options="cities" />
      <p class="tip">当前值：{{ city ?? '未选择' }}</p>
    </section>

    <section>
      <h3>远程搜索 · options 传函数即自动开启搜索</h3>
      <USelect v-model="remote" :options="searchCities" placeholder="输入城市名" />
      <p class="tip">函数入参是查询词，返回值直接作为面板选项；请求序号由组件内部防抖、去竞态。</p>
    </section>

    <section>
      <h3>可创建 · filterable + creatable</h3>
      <USelect
        v-model="created"
        :options="cities"
        filterable
        creatable
        placeholder="输入后可直接创建"
      />
    </section>

    <section>
      <h3>回显兜底 · text 处理“选项已被删除”</h3>
      <USelect v-model="removed" :options="cities" text="已下架的城市" />
      <p class="tip">未命中选项时优先展示 text；不传 text 则直接展示原始值（可能露出编码）。</p>
    </section>

    <section>
      <h3>嵌入 UFormItem 自动变行式</h3>
      <UFormItem label="城市">
        <USelect v-model="city" :options="cities" />
      </UFormItem>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, USelect } from '@veltra/mobile'
import { shallowRef } from 'vue'

const cities = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' },
  { label: '广州', value: 'guangzhou' },
  { label: '深圳', value: 'shenzhen' },
  { label: '杭州', value: 'hangzhou' },
  { label: '成都', value: 'chengdu' }
]

const city = shallowRef<string>('beijing')
const remote = shallowRef<string>()
const created = shallowRef<string>()
const removed = shallowRef('sanya')

/** 远程搜索：返回 Promise 即启用搜索框 */
function searchCities(qs: string) {
  return Promise.resolve(cities.filter((item) => item.label.includes(qs)))
}
</script>
