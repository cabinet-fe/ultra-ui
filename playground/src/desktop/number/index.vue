<template>
  <div class="demo">
    <section>
      <h3>基础用法 · value 为必填数字</h3>
      <div class="row">
        <u-number :value="1234567.891" />
        <u-number :value="1234.5678" :precision="2" />
      </div>
    </section>

    <section>
      <h3>format · currency / percent / decimal</h3>
      <div class="row">
        <u-number :value="1234.5" format="currency" />
        <u-number :value="0.256" format="percent" />
        <u-number :value="1234.5" format="decimal" :min-precision="2" />
      </div>
      <p class="tip">
        currency 固定人民币；percent 收小数（0.256 → 26%）；精度由 precision / max-precision /
        min-precision 控制。
      </p>
    </section>

    <section>
      <h3>tween · 值变化时补间到新值，duration 控制时长</h3>
      <div class="row">
        <u-number :value="amount" tween format="currency" />
        <u-button size="small" @click="amount += 1000">+1000</u-button>
        <u-button size="small" @click="amount -= 1000">-1000</u-button>
      </div>
      <p class="tip">tween 挂载时就从 0 补间到初始值（不是直接显示终值），duration 默认 800ms。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UNumber } from '@veltra/desktop'
import { shallowRef } from 'vue'

const amount = shallowRef(1000)
</script>
