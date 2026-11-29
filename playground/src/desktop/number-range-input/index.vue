<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定 [起始, 结束] 元组</h3>
      <u-number-range-input v-model="range" style="width: 320px" />
      <p class="tip">值：{{ range }}</p>
    </section>

    <section>
      <h3>min / max / step · 边界约束与两端占位、分隔符</h3>
      <u-number-range-input
        v-model="bounded"
        :min="0"
        :max="100"
        :step="5"
        start-placeholder="最小"
        end-placeholder="最大"
        separator="至"
        style="width: 320px"
      />
    </section>

    <section>
      <h3>v-model:start / v-model:end · 拆成两侧单独绑定</h3>
      <u-number-range-input
        v-model:start="start"
        v-model:end="end"
        :min="0"
        :max="50"
        style="width: 320px"
      />
      <p class="tip">
        start={{ start }}，end={{ end }}；有坑：失焦时若 start &gt; end，刚改的一侧被压回另一侧。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { NumberRangeTuple } from '@veltra/desktop'
import { UNumberRangeInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const range = shallowRef<NumberRangeTuple>([undefined, undefined])
const bounded = shallowRef<NumberRangeTuple>([10, 80])
const start = shallowRef<number | undefined>(5)
const end = shallowRef<number | undefined>(20)
</script>
