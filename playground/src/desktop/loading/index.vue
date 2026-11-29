<template>
  <div class="demo">
    <section>
      <h3>ULoading · 四种动画，绝对定位铺满父容器</h3>
      <div class="grid">
        <div
          v-for="t of types"
          :key="t"
          style="
            position: relative;
            height: 96px;
            border: 1px solid var(--u-border-color);
            border-radius: 8px;
          "
        >
          <u-loading :type="t" />
        </div>
      </div>
      <p class="tip">
        组件是 position: absolute + 100% 宽高，父容器必须自带 position: relative 与高度。
      </p>
    </section>

    <section>
      <h3>v-loading:[type] · 指令按布尔值挂载遮罩，并给目标元素补 position: relative</h3>
      <div class="row" style="margin-bottom: 12px">
        <u-button type="primary" size="small" @click="loading = !loading">
          {{ loading ? '停止加载' : '开始加载' }}
        </u-button>
        <u-segment v-model="type" :items="typeItems" size="small" />
      </div>
      <u-table
        v-loading:[type]="loading"
        row-key="id"
        border
        style="height: 200px"
        :columns="columns"
        :data="rows"
      />
      <p class="tip">遮罩整块覆盖目标元素并阻断点击；值为 falsy 时移除。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, ULoading, USegment, UTable, defineTableColumns, vLoading } from '@veltra/desktop'
import type { LoadingType } from '@veltra/desktop'
import { shallowRef } from 'vue'

const types: LoadingType[] = ['dual-ring', 'dot', 'ring', 'bars']
const typeItems = types.map((t) => ({ label: t, value: t }))

const type = shallowRef<LoadingType>('dual-ring')
const loading = shallowRef(true)

const columns = defineTableColumns([
  { key: 'name', name: '姓名', width: 120 },
  { key: 'age', name: '年龄', align: 'center' },
  { key: 'city', name: '城市' }
])

const rows = [
  { id: 1, name: '张三', age: 28, city: '苏州' },
  { id: 2, name: '李四', age: 32, city: '杭州' },
  { id: 3, name: '王五', age: 45, city: '上海' }
]
</script>
