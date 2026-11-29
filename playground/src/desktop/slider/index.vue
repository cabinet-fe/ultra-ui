<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定 number</h3>
      <u-slider v-model="value" />
      <p class="tip">当前值：{{ value }}</p>
    </section>

    <section>
      <h3>min / max / step · 设置步长后轨道上显示刻度</h3>
      <u-slider v-model="value" :min="0" :max="100" :step="10" />
    </section>

    <section>
      <h3>range · v-model 改绑 [起始, 结束]，两端可拖动</h3>
      <u-slider v-model="range" range />
      <p class="tip">拖动中值会排序，父级始终收到 [小, 大]。</p>
    </section>

    <section>
      <h3>vertical · 竖向滑块必须显式给高度，否则塌陷成 0</h3>
      <div class="row">
        <u-slider v-model="value" vertical style="height: 160px" />
        <u-slider v-model="value" vertical disabled style="height: 160px" />
      </div>
      <p class="tip">竖向模式自身 height 是 100%，高度取自外部容器；disabled 下不响应拖动。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { USlider } from '@veltra/desktop'
import { shallowRef } from 'vue'

const value = shallowRef(40)
const range = shallowRef<[number, number]>([20, 70])
</script>
