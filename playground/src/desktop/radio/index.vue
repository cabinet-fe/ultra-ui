<template>
  <div class="demo">
    <section>
      <h3>u-radio · 多个单选项共享一个 v-model</h3>
      <div class="row">
        <u-radio v-for="item of plans" :key="item.value" v-model="single" :value="item.value">
          {{ item.label }}
        </u-radio>
      </div>
      <p class="tip">当前值：{{ single }}</p>
    </section>

    <section>
      <h3>u-radio-group · items 数据驱动，一项一个 u-radio</h3>
      <u-radio-group v-model="grouped" :items="plans" />
    </section>

    <section>
      <h3>disabled / disabledItem / block</h3>
      <div class="stack">
        <u-radio-group
          v-model="grouped"
          :items="plans"
          :disabled-item="(i) => i.value === 'free'"
        />
        <u-radio-group v-model="grouped" :items="plans" block />
        <u-radio-group v-model="grouped" :items="plans" disabled />
      </div>
      <p class="tip">block 用于纵向排列；disabled 整组禁用，disabledItem 精确到单项。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { URadio, URadioGroup } from '@veltra/desktop'
import { shallowRef } from 'vue'

const plans = [
  { label: '免费版', value: 'free' },
  { label: '专业版', value: 'pro' },
  { label: '企业版', value: 'enterprise' }
]

const single = shallowRef('pro')
const grouped = shallowRef('pro')
</script>
