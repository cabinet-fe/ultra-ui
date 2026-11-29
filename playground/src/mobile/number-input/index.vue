<template>
  <div class="demo">
    <section>
      <h3>基础用法</h3>
      <div class="stack" style="width: 100%">
        <UNumberInput v-model="count" :step="1" placeholder="数量" />
        <UNumberInput v-model="price" :step="0.5" :max-precision="2" suffix="元" />
      </div>
    </section>

    <section>
      <h3>min / max 限制范围</h3>
      <UNumberInput v-model="limited" :min="0" :max="100" :step="10" placeholder="0 ~ 100" />
      <p class="tip">输入时模型立即被夹到边界，但输入框显示原始文本，失焦后才回写为夹取后的值。</p>
    </section>

    <section>
      <h3>精度与货币 · precision / currency + multiple</h3>
      <div class="stack" style="width: 100%">
        <UNumberInput v-model="precise" :precision="2" placeholder="固定两位小数" />
        <UNumberInput v-model="cents" currency :multiple="100" placeholder="分值绑定，按元展示" />
      </div>
      <p class="tip">currency 只改展示；multiple=100 时 v-model 存的是“分”，避免浮点误差。</p>
    </section>

    <section>
      <h3>嵌入 UFormItem 自动变行式</h3>
      <UFormItem label="数量">
        <UNumberInput v-model="count" :step="1" />
      </UFormItem>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, UNumberInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const count = shallowRef<number>(1)
const price = shallowRef<number>(0)
const limited = shallowRef<number>(30)
const precise = shallowRef<number>(0)
const cents = shallowRef<number>(19900)
</script>
