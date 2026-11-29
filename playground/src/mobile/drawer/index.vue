<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 不传 placement 即底部抽屉，按住顶部把手下拉可关闭</h3>
      <UButton type="primary" @click="bottom = true">打开底部抽屉</UButton>
      <UDrawer v-model="bottom" title="筛选" show-close @closed="closed++">
        <p>点遮罩、点关闭按钮、下拉顶部把手都会关闭。</p>
        <div class="row" style="margin-top: 12px">
          <UButton @click="bottom = false">重置</UButton>
          <UButton type="primary" @click="bottom = false">确定</UButton>
        </div>
      </UDrawer>
      <p class="tip">
        打开期间背景滚动被锁定，完全关闭后触发 closed（{{ closed }} 次）并恢复原滚动位置。
      </p>
    </section>

    <section>
      <h3>placement · 四向边缘滑入，沿各自方向的把手拖拽关闭</h3>
      <div class="row">
        <UButton v-for="item of placements" :key="item.value" @click="opened[item.value] = true">
          {{ item.label }}
        </UButton>
      </div>
      <UDrawer
        v-for="item of placements"
        :key="item.value"
        v-model="opened[item.value]"
        :placement="item.value"
        :title="`${item.label}抽屉`"
        show-close
      >
        <p>{{ item.hint }}</p>
      </UDrawer>
    </section>

    <section>
      <h3>无标题 · 不传 title 不渲染标题栏，show-close 控制右上角关闭按钮</h3>
      <UButton @click="plain = true">仅关闭按钮</UButton>
      <UDrawer v-model="plain" show-close>
        <p>内容全部来自默认插槽，适合自定义面板头部。</p>
      </UDrawer>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { DrawerPlacement } from '@veltra/mobile'
import { UButton, UDrawer } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const bottom = shallowRef(false)
const plain = shallowRef(false)
const closed = shallowRef(0)

const placements: { value: DrawerPlacement; label: string; hint: string }[] = [
  { value: 'left', label: '左侧', hint: '按住右内沿竖把手向左拖关闭。' },
  { value: 'right', label: '右侧', hint: '按住左内沿竖把手向右拖关闭。' },
  { value: 'top', label: '顶部', hint: '按住底部横把手向上推关闭。' },
  { value: 'bottom', label: '底部', hint: '按住顶部横把手向下拉关闭。' }
]

const opened = reactive<Record<DrawerPlacement, boolean>>({
  left: false,
  right: false,
  top: false,
  bottom: false
})
</script>
