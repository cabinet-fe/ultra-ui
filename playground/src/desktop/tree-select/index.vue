<template>
  <div class="demo">
    <section>
      <h3>基础用法 · data 树数据，v-model 存节点 value</h3>
      <u-tree-select v-model="region" :data="regions" expand-all style="width: 240px" />
      <p class="tip">默认取 label / value 字段（不同则用 label-key / value-key）；父级默认可选。</p>
    </section>

    <section>
      <h3>filterable / disabled-node · 可搜索，父节点禁用后只允许选叶子</h3>
      <u-tree-select
        v-model="region"
        :data="regions"
        expand-all
        filterable
        :disabled-node="(_, node) => !!node.children?.length"
        style="width: 240px"
      />
      <p class="tip">filterable 只按 label 文本匹配，并自动展开命中节点的祖先。</p>
    </section>

    <section>
      <h3>函数式 data · 远程搜索（自动启用过滤，200ms 防抖）</h3>
      <u-tree-select v-model="region" :data="remoteRegions" style="width: 240px" />
      <p class="tip">命中节点的祖先链需一并返回，否则搜索结果无法展开层级。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const regions = [
  {
    label: '华东',
    value: 'east',
    children: [
      { label: '上海', value: 'sh' },
      { label: '杭州', value: 'hz' }
    ]
  },
  { label: '华南', value: 'south', children: [{ label: '广州', value: 'gz' }] }
]

const region = shallowRef('hz')

/** 入参是查询词，命中节点的祖先链要一起返回 */
async function remoteRegions(qs: string) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  return regions.filter(
    (item) => item.label.includes(qs) || item.children?.some((child) => child.label.includes(qs))
  )
}
</script>
