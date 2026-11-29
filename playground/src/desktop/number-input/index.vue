<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定 number，清空后为 undefined</h3>
      <u-number-input v-model="basic" style="width: 200px" />
      <p class="tip">当前值：{{ basic ?? '—' }}</p>
    </section>

    <section>
      <h3>currency / precision · 金额格式与小数位</h3>
      <div class="row">
        <u-number-input v-model="price" currency :precision="2" style="width: 200px" />
        <u-number-input v-model="price" :max-precision="2" style="width: 200px" />
      </div>
      <p class="tip">precision 固定小数位，max-precision 只限制上限不补零。</p>
    </section>

    <section>
      <h3>step / min / max · 步进按钮，越界自动钳到边界</h3>
      <u-number-input v-model="amount" :step="100" :min="0" :max="1000" style="width: 200px" />
    </section>

    <section>
      <h3>multiple · 展示值 = modelValue / multiple，存真实值</h3>
      <u-number-input
        v-model="budget"
        :multiple="10000"
        currency
        suffix="万元"
        style="width: 200px"
      />
      <p class="tip">输入 1 时 modelValue 仍为 {{ budget }}，读取方不需要再换算。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UNumberInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const basic = shallowRef<number>()
const price = shallowRef(1299)
const amount = shallowRef(500)
const budget = shallowRef(10000)
</script>
