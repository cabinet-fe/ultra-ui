<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认 dataType="string"，v-model 是 'yyyy-MM-dd' 字符串</h3>
      <div class="row">
        <u-date-picker v-model="day" style="width: 200px" />
        <span class="hint">值：{{ day }}</span>
      </div>
    </section>

    <section>
      <h3>type · 选择粒度 date / month / year</h3>
      <div class="row">
        <u-date-picker v-model="month" type="month" style="width: 180px" />
        <u-date-picker v-model="year" type="year" style="width: 180px" />
      </div>
    </section>

    <section>
      <h3>data-type · 绑定 Date 对象或时间戳，避免手工格式转换</h3>
      <div class="row">
        <u-date-picker v-model="asDate" data-type="date" style="width: 200px" />
        <u-date-picker v-model="asTimestamp" data-type="timestamp" style="width: 200px" />
      </div>
      <p class="tip">dataType 决定 v-model 的类型；只有 string 时才受 valueFormat 影响。</p>
    </section>

    <section>
      <h3>disabled-date · 返回 true 的日期不可选</h3>
      <u-date-picker v-model="limited" :disabled-date="beforeCutoff" style="width: 200px" />
      <p class="tip">回调入参是 (Dater, 原生 Date)；只禁用点击，不会清掉已有的非法值。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UDatePicker } from '@veltra/desktop'
import { shallowRef } from 'vue'

const day = shallowRef('2026-06-01')
const month = shallowRef('2026-06')
const year = shallowRef('2026')
const asDate = shallowRef<Date>(new Date(2026, 5, 1))
/** 时间戳与 Date 同一天（本地时区构造，避免时区偏移） */
const asTimestamp = shallowRef(new Date(2026, 5, 1).getTime())
const limited = shallowRef('2026-06-15')

/** 早于 2026-06-01 的日期置灰（固定日期，避免演示随系统时间变化） */
function beforeCutoff(d: { timestamp: number }) {
  return d.timestamp < new Date(2026, 5, 1).getTime()
}
</script>
