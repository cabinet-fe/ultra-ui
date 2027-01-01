<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定布尔值</h3>
      <div class="row">
        <u-checkbox v-model="agree">同意协议</u-checkbox>
        <span class="hint">当前：{{ agree }}</span>
      </div>
    </section>

    <section>
      <h3>u-checkbox-group + indeterminate · 全选、半选都由父级推导</h3>
      <div class="stack">
        <u-checkbox v-model="all" :indeterminate="partly">全选</u-checkbox>
        <u-checkbox-group v-model="picked" :items="hobbyItems" />
      </div>
      <p class="tip">indeterminate 只控制视觉，组件不会按子项自动推导半选状态。</p>
    </section>

    <section>
      <h3>block 竖排；disabled 整组禁用</h3>
      <div class="row" style="align-items: flex-start; gap: 48px">
        <u-checkbox-group v-model="skills" :items="skillItems" block />
        <u-checkbox-group v-model="skills" :items="skillItems" disabled />
      </div>
      <p class="tip">items 默认取 label / value，字段不同时用 label-key / value-key 指定。</p>
    </section>

    <section>
      <h3>u-checkbox-button · 按钮形态，type 决定选中色</h3>
      <div class="row">
        <u-checkbox-button v-model="deepThink" type="success">深度思考</u-checkbox-button>
        <u-checkbox-button v-model="roundBtn" type="primary" round>圆角按钮</u-checkbox-button>
      </div>
    </section>

    <section>
      <h3>readonly / readonlyVisibilityLimit · 只读折叠，悬停 +N 查看全部</h3>
      <u-checkbox-group
        :model-value="readonlyHobbies"
        :items="hobbyItems"
        readonly
        :readonly-visibility-limit="2"
      />
      <p class="tip">
        只读态默认展示全部标签；设置 readonly-visibility-limit 后超出部分折叠为 +N。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCheckbox, UCheckboxButton, UCheckboxGroup } from '@veltra/desktop'
import { computed, shallowRef } from 'vue'

const hobbyItems = [
  { label: '阅读', value: 'read' },
  { label: '运动', value: 'sport' },
  { label: '音乐', value: 'music' },
  { label: '旅行', value: 'travel' }
]

const skillItems = [
  { label: 'Vue', value: 'vue' },
  { label: 'React', value: 'react' },
  { label: 'Node', value: 'node' }
]

const agree = shallowRef(false)
const deepThink = shallowRef(false)
const roundBtn = shallowRef(true)
const skills = shallowRef<string[]>(['vue'])
const picked = shallowRef<string[]>(['read'])
const readonlyHobbies = shallowRef<string[]>(['read', 'sport', 'music', 'travel'])

/** 全选：get 由子项推导，set 一次性写满 / 清空 */
const all = computed({
  get: () => picked.value.length === hobbyItems.length,
  set: (checked) => (picked.value = checked ? hobbyItems.map((i) => i.value) : [])
})

const partly = computed(() => picked.value.length > 0 && picked.value.length < hobbyItems.length)
</script>
