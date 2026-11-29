<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 是 [开始, 结束] 字符串数组</h3>
      <div class="row">
        <u-date-range-picker v-model="range" style="width: 320px" />
        <span class="hint">值：{{ range?.join(' ~ ') }}</span>
      </div>
    </section>

    <section>
      <h3>placeholder 分别配置两端的占位文案</h3>
      <u-date-range-picker
        v-model="empty"
        :placeholder="['入住日期', '离店日期']"
        style="width: 320px"
      />
    </section>

    <section>
      <h3>type="month" · 按月选区间</h3>
      <u-date-range-picker v-model="months" type="month" style="width: 260px" />
    </section>

    <section>
      <h3>disabled-date · 按天禁选（此处禁周末）</h3>
      <u-date-range-picker v-model="closed" :disabled-date="isWeekend" style="width: 320px" />
      <p class="tip">清空后 v-model 是 undefined，不是 ['', '']，做判空别只判断数组长度。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UDateRangePicker } from '@veltra/desktop'
import { shallowRef } from 'vue'

const range = shallowRef<[string, string] | undefined>(['2026-06-01', '2026-06-07'])
const empty = shallowRef<[string, string] | undefined>()
const months = shallowRef<[string, string] | undefined>(['2026-01', '2026-06'])
const closed = shallowRef<[string, string] | undefined>(['2026-06-01', '2026-06-07'])

/** 周末不可选（weekDay：0 = 周日，6 = 周六） */
function isWeekend(d: { weekDay: number }) {
  return d.weekDay === 0 || d.weekDay === 6
}
</script>
