<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 受控选中态</h3>
      <div class="row">
        <UCheckTag v-model="checked">标签</UCheckTag>
        <span>当前：{{ checked ? '已选中' : '未选中' }}</span>
      </div>
      <p class="tip">触控热区已扩到 44×44。</p>
    </section>

    <section>
      <h3>只传 checked 不会切换 · 组件不自持状态</h3>
      <div class="row">
        <UCheckTag checked>默认选中</UCheckTag>
        <UCheckTag>默认未选中</UCheckTag>
      </div>
      <p class="tip">checked 只控制外观，点击只派发事件；要能点必须 v-model。</p>
    </section>

    <section>
      <h3>多选 · 每项各自 v-model</h3>
      <div class="row">
        <UCheckTag v-for="item in skills" :key="item.name" v-model="item.checked">
          {{ item.name }}
        </UCheckTag>
      </div>
    </section>

    <section>
      <h3>disabled · 不切换、不派发事件</h3>
      <div class="row">
        <UCheckTag v-model="ban" disabled>禁用 · 选中</UCheckTag>
        <UCheckTag :model-value="false" disabled>禁用 · 未选</UCheckTag>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCheckTag } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const checked = shallowRef(true)
const ban = shallowRef(true)
const skills = reactive([
  { name: 'Vue', checked: true },
  { name: 'TypeScript', checked: false },
  { name: 'Vite', checked: true }
])
</script>
