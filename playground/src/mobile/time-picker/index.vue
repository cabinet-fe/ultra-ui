<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 存字符串（默认 HH:mm:ss）</h3>
      <UTimePicker v-model="time" />
      <p class="tip">当前值：{{ time || '未选择' }}</p>
    </section>

    <section>
      <h3>dataType · timestamp / date</h3>
      <div class="stack" style="width: 100%">
        <UTimePicker v-model="stamp" data-type="timestamp" />
        <UTimePicker v-model="dateObj" data-type="date" />
      </div>
    </section>

    <section>
      <h3>disabledHours / Minutes / Seconds 逐级禁用</h3>
      <UTimePicker
        v-model="limited"
        :disabled-hours="() => [0, 1, 2, 3, 4, 5, 18, 19, 20, 21, 22, 23]"
        :disabled-minutes="(hour) => (hour === 8 ? [0, 15, 30, 45] : [])"
      />
      <p class="tip">禁用的分钟依赖已选小时：函数入参是当前小时，返回需禁用的数值数组。</p>
    </section>

    <section>
      <h3>format 只改展示，valueFormat 决定落盘格式</h3>
      <UTimePicker v-model="formatted" format="HH时mm分" value-format="HH:mm" />
    </section>

    <section>
      <h3>嵌入 UFormItem 自动变行式</h3>
      <UFormItem label="开始时间">
        <UTimePicker v-model="time" />
      </UFormItem>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, UTimePicker } from '@veltra/mobile'
import { shallowRef } from 'vue'

/** 固定基准时间，避免用当前时间导致渲染结果随机 */
const BASE = new Date(2026, 10, 28, 9, 30, 0)

const time = shallowRef('09:30:00')
const stamp = shallowRef(BASE.getTime())
const dateObj = shallowRef(BASE)
const limited = shallowRef('08:20:00')
const formatted = shallowRef('09:30')
</script>
