<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认插槽是触发元素，content 是提示文案</h3>
      <div class="row">
        <u-tip content="hover 触发，默认在上方">
          <u-button>hover</u-button>
        </u-tip>
        <u-tip content="点击外部关闭" trigger="click">
          <u-button>click</u-button>
        </u-tip>
        <u-tip content="disabled 时不响应" disabled>
          <u-button>禁用</u-button>
        </u-tip>
        <u-tip content="hover 500ms 后才弹出" :show-delay="500">
          <u-button>show-delay</u-button>
        </u-tip>
      </div>
      <p class="tip">hover 关闭有 250ms 缓冲；show-delay 仅对 trigger="hover" 生效。</p>
    </section>

    <section>
      <h3>direction · 四个方向，空间不足时自动翻转</h3>
      <div class="row" style="padding: 4px 40px">
        <u-tip v-for="d of directions" :key="d" :content="`direction: ${d}`" :direction="d">
          <u-button>{{ d }}</u-button>
        </u-tip>
      </div>
    </section>

    <section>
      <h3>type · 语义色；alignment 控制与触发元素的对齐</h3>
      <div class="row">
        <u-tip v-for="t of types" :key="t" :type="t" :content="t" alignment="start">
          <u-button>{{ t }}</u-button>
        </u-tip>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TipDirection, TipType } from '@veltra/desktop'
import { UButton, UTip } from '@veltra/desktop'

const directions: TipDirection[] = ['top', 'bottom', 'left', 'right']
const types: TipType[] = ['primary', 'success', 'warning', 'danger']
</script>
