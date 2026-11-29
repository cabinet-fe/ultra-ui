<template>
  <div class="demo">
    <section>
      <h3>v-model · 传入月份控制显示，组件只渲染，不含头部与翻页</h3>
      <div class="row">
        <u-button size="small" @click="shift(-1)">上一月</u-button>
        <u-button size="small" @click="shift(1)">下一月</u-button>
        <span class="hint">当前：{{ month }}</span>
      </div>
      <u-calendar v-model="month" style="max-width: 420px" />
      <p class="tip">modelValue 为 'YYYY-MM' 或 'YYYY-MM-DD'，默认当月；换月需外部改值。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UCalendar } from '@veltra/desktop'
import { shallowRef } from 'vue'

const now = new Date()
const month = shallowRef(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

function shift(delta: number) {
  const [y, m] = month.value.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  month.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
</script>
