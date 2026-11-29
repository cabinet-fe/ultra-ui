<template>
  <div class="demo">
    <section>
      <h3>基础用法 · options 数组，v-model 绑定 value</h3>
      <u-select v-model="city" :options="cityOptions" style="width: 240px" />
      <p class="tip">
        默认取 label / value 字段（字段不同则传 label-key / value-key）；需要冗余文案时补
        v-model:text：命中回写 label，未命中且不传 text 时原样露出 code。
      </p>
    </section>

    <section>
      <h3>filterable / creatable · 输入过滤，未命中的输入可创建成新选项</h3>
      <u-select v-model="tag" :options="tagOptions" filterable creatable style="width: 240px" />
      <p class="tip">回车把当前输入创建为选项，之后并入组件内部列表参与搜索。</p>
    </section>

    <section>
      <h3>options 传函数 · 远程搜索，自动开启过滤（200ms 防抖）</h3>
      <u-select v-model="remote" :options="searchCity" style="width: 240px" />
      <p class="tip">入参是查询词，初始以空串调用一次；返回 Promise 期间面板显示 loading。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { USelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const cityOptions = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' },
  { label: '广州', value: 'guangzhou' }
]

const tagOptions = [
  { label: '前端', value: 'fe' },
  { label: '后端', value: 'be' },
  { label: '设计', value: 'design' }
]

const city = shallowRef('shanghai')
const tag = shallowRef('')
const remote = shallowRef('')

async function searchCity(qs: string) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  return cityOptions.filter((item) => item.label.includes(qs))
}
</script>
