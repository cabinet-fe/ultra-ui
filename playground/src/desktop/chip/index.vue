<template>
  <div class="demo">
    <section>
      <h3>UChip · v-model 单值，同组共享 name 才能方向键切换</h3>
      <div class="row">
        <u-chip v-model="single" name="demo" value="a">选项一</u-chip>
        <u-chip v-model="single" name="demo" value="b">选项二</u-chip>
        <u-chip v-model="single" name="demo" value="c" disabled>禁用项</u-chip>
      </div>
      <p class="tip">手写 UChip 时 name 必须相同，否则方向键不能组内移动。当前：{{ single }}</p>
    </section>

    <section>
      <h3>UChipGroup · items + v-model，name / 键盘 / 溢出全自动</h3>
      <u-chip-group v-model="grouped" :items="items" :disabled-item="(i) => i.value === 'b'" />
      <u-chip-group v-model="grouped" :items="items" size="small" />
      <p class="tip">disabled-item 返回 true 的项不可选；size 整组统一。</p>
    </section>

    <section>
      <h3>readonly / disabled · readonly 渲染纯文本，disabled 整组不可选</h3>
      <u-chip-group v-model="grouped" :items="items" readonly />
      <u-chip-group v-model="grouped" :items="items" disabled />
    </section>

    <section>
      <h3>窄容器溢出 · 被截断项点击先滚入可视区</h3>
      <div style="width: 220px; border: 1px dashed var(--u-border-color); border-radius: 8px">
        <u-chip-group v-model="overflow" :items="many" />
      </div>
      <p class="tip">容器宽度不足时自动出现边缘渐隐，滚动与吸附由组件处理。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UChip, UChipGroup } from '@veltra/desktop'
import { shallowRef } from 'vue'

const single = shallowRef('a')
const grouped = shallowRef('a')
const overflow = shallowRef('north')

const items = [
  { label: '选项一', value: 'a' },
  { label: '选项二', value: 'b' },
  { label: '选项三', value: 'c' }
]

const many = [
  { label: '华北 · 北京', value: 'north' },
  { label: '东北 · 沈阳', value: 'northeast' },
  { label: '华东 · 上海', value: 'east' },
  { label: '华中 · 武汉', value: 'central' },
  { label: '华南 · 广州', value: 'south' },
  { label: '西南 · 成都', value: 'southwest' }
]
</script>
