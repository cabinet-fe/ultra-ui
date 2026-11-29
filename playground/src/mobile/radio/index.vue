<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 同一组共享一个 v-model</h3>
      <div class="stack">
        <URadio v-model="picked" :value="1" label="选项一" />
        <URadio v-model="picked" :value="2" label="选项二" />
      </div>
      <p class="tip">当前值：{{ picked }}</p>
    </section>

    <section>
      <h3>默认插槽代替 label</h3>
      <div class="stack">
        <URadio v-model="slotPicked" value="a">货到付款</URadio>
        <URadio v-model="slotPicked" value="b">在线支付</URadio>
      </div>
    </section>

    <section>
      <h3>disabled · 单个选项禁用，整组仍可选</h3>
      <div class="stack">
        <URadio v-model="picked" :value="1" disabled label="禁用·已选" />
        <URadio v-model="picked" :value="2" label="可选中" />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { URadio } from '@veltra/mobile'
import { shallowRef } from 'vue'

const picked = shallowRef<number>(1)
const slotPicked = shallowRef('a')
</script>
