<template>
  <div class="demo">
    <section>
      <h3>基础用法 · rows 控制初始高度</h3>
      <UTextarea v-model="text" :rows="3" placeholder="请输入多行内容" />
    </section>

    <section>
      <h3>showCount 字数统计，需同时传 maxlength</h3>
      <UTextarea v-model="limited" :maxlength="50" show-count placeholder="最多 50 字" />
      <p class="tip">只传 show-count 不传 maxlength 时计数不渲染。</p>
    </section>

    <section>
      <h3>autosize 自适应高度</h3>
      <UTextarea v-model="auto" autosize placeholder="内容增多时自动长高" />
    </section>

    <section>
      <h3>长控件放进 UFormItem 用 label 在上方</h3>
      <UFormItem label="留言" label-position="top">
        <UTextarea v-model="remark" :rows="2" placeholder="请输入留言" />
      </UFormItem>
      <p class="tip">行式（label 在左）会把文本域挤窄，长文本一律 label-position="top"。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, UTextarea } from '@veltra/mobile'
import { shallowRef } from 'vue'

const text = shallowRef('')
const limited = shallowRef('')
const auto = shallowRef('')
const remark = shallowRef('')
</script>
