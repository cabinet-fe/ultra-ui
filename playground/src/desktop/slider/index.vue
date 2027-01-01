<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 从最小值到当前值显示进度</h3>
      <u-slider v-model="value" />
      <p class="tip">当前值：{{ value }}</p>
    </section>

    <section>
      <h3>step / trackBackgrounds · 按档位设置滑轨背景</h3>
      <div class="stack" style="max-width: 280px">
        <u-slider v-model="level" :max="3" :step="1" />
        <u-slider
          v-model="level"
          size="small"
          :max="3"
          :step="1"
          :track-backgrounds="backgrounds"
        />
      </div>
      <p class="tip">
        当前档位 {{ level }}。最低档使用中性底色，其余档位上方使用主题色，下方使用自定义背景。
      </p>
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
const level = shallowRef(0)
const backgrounds = {
  1: 'var(--u-color-success)',
  2: 'var(--u-color-info)',
  3: 'linear-gradient(90deg, var(--u-color-info), var(--u-color-primary))'
}
const range = shallowRef<[number, number]>([20, 70])
</script>
