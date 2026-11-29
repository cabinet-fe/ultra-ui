<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 存字符串（默认 yyyy-MM-dd）</h3>
      <UDatePicker v-model="day" />
      <p class="tip">当前值：{{ day || '未选择' }}</p>
    </section>

    <section>
      <h3>type · date / month / year</h3>
      <div class="stack" style="width: 100%">
        <UDatePicker v-model="day" type="date" />
        <UDatePicker v-model="month" type="month" />
        <UDatePicker v-model="year" type="year" />
      </div>
    </section>

    <section>
      <h3>dataType · string（默认）/ timestamp / date</h3>
      <div class="stack" style="width: 100%">
        <UDatePicker v-model="stamp" data-type="timestamp" />
        <UDatePicker v-model="dateObj" data-type="date" />
      </div>
      <p class="tip">dataType 非 string 时 valueFormat 失效，绑定的就是原始时间戳 / Date。</p>
    </section>

    <section>
      <h3>disabledDate 禁用不可选日期</h3>
      <UDatePicker v-model="future" :disabled-date="beforeToday" />
      <p class="tip">返回 true 的日期置灰不可选：入参是 Dater，按 timestamp 比较。</p>
    </section>

    <section>
      <h3>format 只改展示，valueFormat 决定落盘格式</h3>
      <UDatePicker v-model="formatted" format="yyyy年MM月dd日" value-format="yyyy/MM/dd" />
    </section>

    <section>
      <h3>disabled / readonly / clearable=false</h3>
      <div class="stack" style="width: 100%">
        <UDatePicker v-model="day" disabled />
        <UDatePicker v-model="day" readonly />
        <UDatePicker v-model="day" :clearable="false" />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { Dater } from '@cat-kit/core'
import { UDatePicker } from '@veltra/mobile'
import { shallowRef } from 'vue'

/** 固定基准日，避免用当前时间导致渲染结果随机 */
const BASE = new Date(2026, 10, 28)

const day = shallowRef('2026-11-28')
const month = shallowRef('2026-11')
const year = shallowRef('2026')
const stamp = shallowRef(BASE.getTime())
const dateObj = shallowRef(BASE)
const future = shallowRef('')
const formatted = shallowRef('2026/11/28')

/** 返回 true 的日期不可选：入参是 Dater，按 timestamp 比较 */
function beforeToday(d: Dater) {
  return d.timestamp <= BASE.getTime()
}
</script>
