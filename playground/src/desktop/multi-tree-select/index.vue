<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 多选，v-model 是勾选值的数组，父子默认联动</h3>
      <u-multi-tree-select v-model="cities" :data="tree" style="width: 320px" />
      <p class="tip">勾父节点等于勾满全部子孙，父节点 value 也会写进 v-model。</p>
    </section>

    <section>
      <h3>check-strictly · 关闭父子联动，勾子项不自动勾父级</h3>
      <u-multi-tree-select
        v-model="strict"
        :data="tree"
        check-strictly
        expand-all
        style="width: 320px"
      />
    </section>

    <section>
      <h3>filterable / show-checkbox · 关键字过滤 + 只给叶子渲染复选框</h3>
      <u-multi-tree-select
        v-model="leafOnly"
        :data="tree"
        filterable
        expand-all
        :show-checkbox="(_item, node) => !node.children?.length"
        style="width: 320px"
      />
      <p class="tip">父节点仍可展开查看子项，但不会出现在 v-model 与标签里。</p>
    </section>

    <section>
      <h3>readonly / readonlyVisibilityLimit · 只读折叠，悬停 +N 查看全部</h3>
      <u-multi-tree-select
        :model-value="readonlyCities"
        :data="tree"
        readonly
        :readonly-visibility-limit="2"
        style="width: 320px"
      />
      <p class="tip">
        只读态默认展示全部标签；设置 readonly-visibility-limit 后超出部分折叠为 +N。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UMultiTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const tree = [
  {
    label: '华东',
    value: 'east',
    children: [
      { label: '上海', value: 'shanghai' },
      { label: '杭州', value: 'hangzhou' },
      { label: '南京', value: 'nanjing' }
    ]
  },
  {
    label: '华南',
    value: 'south',
    children: [
      { label: '广州', value: 'guangzhou' },
      { label: '深圳', value: 'shenzhen' }
    ]
  }
]

const cities = shallowRef<string[]>(['shanghai'])
const strict = shallowRef<string[]>(['east', 'shanghai'])
const leafOnly = shallowRef<string[]>(['guangzhou'])
const readonlyCities = shallowRef<string[]>(['shanghai', 'hangzhou', 'guangzhou', 'shenzhen'])
</script>
