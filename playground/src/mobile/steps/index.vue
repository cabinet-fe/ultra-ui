<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model:current 绑定步骤索引（0 起），点击步骤项可切换</h3>
      <USteps v-model:current="current" :items="items" />
      <div class="row" style="margin-top: 12px">
        <UButton size="small" @click="current = Math.max(0, Number(current) - 1)">上一步</UButton>
        <UButton size="small" type="primary" @click="next">下一步</UButton>
      </div>
      <p class="tip">当前索引之前的步骤标记为已完成（对勾）；超出屏宽时横向滚动并自动滚入视野。</p>
    </section>

    <section>
      <h3>direction="vertical" · 圆点在左、文案在右</h3>
      <USteps v-model:current="current" :items="items" direction="vertical" />
    </section>

    <section>
      <h3>currentKey · current 取业务键而非索引，适合状态机驱动的流程</h3>
      <USteps :items="keyedItems" current-key="key" current="step-c" />
    </section>

    <section>
      <h3>有坑 · current 不传时所有步骤显示为已完成</h3>
      <USteps :items="items" />
      <p class="tip">未开始流程时请传 current="0"，而不是省略。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USteps } from '@veltra/mobile'
import { shallowRef } from 'vue'

const items = [
  { label: '填写资料' },
  { label: '验证身份' },
  { label: '设置密码' },
  { label: '完成注册' }
]

const keyedItems = [
  { key: 'step-a', label: '提交申请' },
  { key: 'step-b', label: '主管审批' },
  { key: 'step-c', label: '财务复核' },
  { key: 'step-d', label: '归档' }
]

const current = shallowRef<number | string>(1)

function next() {
  current.value = Math.min(items.length - 1, Number(current.value) + 1)
}
</script>
