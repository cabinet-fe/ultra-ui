<template>
  <div class="demo">
    <section>
      <h3>线形进度条 · percentage 自动夹紧到 0~100</h3>
      <u-progress :percentage="30" type="primary" style="margin-bottom: 12px" />
      <u-progress :percentage="75" type="success" />
      <p class="tip">
        条形进度条宽度占满父容器（块级元素）；放进 row / stack 的 flex 容器会被压成文字宽度。
      </p>
    </section>

    <section>
      <h3>小进度 · 文本固定居中于轨道，跨填充边界分色，不会被裁掉</h3>
      <u-progress :percentage="3" type="primary" />
      <p class="tip">填充段内的文字是白色，轨道段是正文色；文本位置不随进度移动。</p>
    </section>

    <section>
      <h3>环形进度条 · circle，size 控制直径</h3>
      <div class="row">
        <u-progress circle type="primary" :percentage="65" :size="90" />
        <u-progress circle :percentage="40" :size="120" type="warning" />
      </div>
    </section>

    <section>
      <h3>状态色 · type 传函数，按百分比返回语义色</h3>
      <u-progress :percentage="used" :type="statusType" />
      <p class="tip">函数入参是夹紧后的百分比，常用于磁盘 / 内存等阈值着色。</p>
    </section>

    <section>
      <h3>slot · 自定义进度文案，作用域提供 percentage 与 type</h3>
      <u-progress :percentage="used" v-slot="{ percentage }" type="primary">
        <span>{{ percentage }}% 已用</span>
      </u-progress>
      <p class="tip">
        插槽内容渲染在轨道中间：填充段内为白色，轨道段为正文色；环形则渲染在圆环中心。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ColorType } from '@veltra/desktop'
import { UProgress } from '@veltra/desktop'
import { shallowRef } from 'vue'

// type 传函数时按百分比返回语义色，入参已夹紧到 0~100
const used = shallowRef(82)

function statusType(value: number): ColorType {
  if (value < 70) return 'success'
  return value < 90 ? 'warning' : 'danger'
}
</script>
