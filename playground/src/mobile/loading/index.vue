<template>
  <div class="demo">
    <section>
      <h3>ULoading · 四种动画，绝对定位铺满父容器</h3>
      <div class="grid">
        <div
          v-for="type of types"
          :key="type"
          style="
            position: relative;
            height: 96px;
            border: 1px solid var(--u-border-color);
            border-radius: 8px;
          "
        >
          <ULoading :type="type" />
        </div>
      </div>
      <p class="tip">
        组件是 position: absolute + 100% 宽高，父容器必须自带 position: relative 与高度。
      </p>
    </section>

    <section>
      <h3>v-loading:[type] · 指令按布尔值挂载遮罩，并给目标元素补 position: relative</h3>
      <div class="row" style="margin-bottom: 12px">
        <UButton type="primary" size="small" @click="loading = !loading">
          {{ loading ? '停止加载' : '开始加载' }}
        </UButton>
        <USegment v-model="type" :items="typeItems" size="small" />
      </div>
      <div v-loading:[type]="loading" style="height: 96px; padding: 8px">
        内容区：加载时整块覆盖并阻断点击
      </div>
      <p class="tip">容器自身没有高度时遮罩不可见 —— 指令只补 position: relative，不补尺寸。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { LoadingType } from '@veltra/mobile'
import { UButton, ULoading, USegment, vLoading } from '@veltra/mobile'
import { shallowRef } from 'vue'

const types: LoadingType[] = ['dual-ring', 'dot', 'ring', 'bars']
const typeItems = types.map((type) => ({ label: type, value: type }))

const type = shallowRef<LoadingType>('dual-ring')
const loading = shallowRef(true)
</script>
