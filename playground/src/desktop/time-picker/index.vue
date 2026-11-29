<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 时/分/秒三列滚动选择，结果格式 HH:mm:ss</h3>
      <u-time-picker v-model="time" style="width: 200px" />
      <p class="tip">modelValue：{{ time || '—' }}</p>
    </section>

    <section>
      <h3>data-type · 值类型可选 string（默认）/ timestamp / date</h3>
      <div class="row">
        <u-time-picker v-model="time" style="width: 200px" />
        <u-time-picker v-model="timestamp" data-type="timestamp" style="width: 200px" />
        <u-time-picker v-model="dateValue" data-type="date" style="width: 200px" />
      </div>
      <p class="tip">
        timestamp 得到 number，date 得到 Date 对象；字符串模式下 format / value-format 控制格式。
      </p>
    </section>

    <section>
      <h3>disabled-hours / minutes / seconds · 精确禁用某些时段</h3>
      <u-time-picker
        v-model="worktime"
        :disabled-hours="() => [0, 1, 2, 3, 4, 5, 18, 19, 20, 21, 22, 23]"
        :disabled-minutes="(hour) => (hour === 8 ? [0, 1, 2, 3, 4, 5] : [])"
        style="width: 200px"
      />
      <p class="tip">三个回调都返回要禁用的序号数组，minutes / seconds 回调带上一级当前值。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UTimePicker } from '@veltra/desktop'
import { shallowRef } from 'vue'

const time = shallowRef('09:30:00')
const timestamp = shallowRef(Date.now())
const dateValue = shallowRef(new Date(2026, 0, 1, 9, 30, 0))
const worktime = shallowRef('08:30:00')
</script>
