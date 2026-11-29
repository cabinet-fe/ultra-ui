<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 控制显隐，title 生成标题栏</h3>
      <u-button type="primary" @click="basic = true">打开抽屉</u-button>
      <u-drawer v-model="basic" title="基础抽屉">
        <p>默认从右侧滑出，内容放在默认插槽。</p>
      </u-drawer>
      <p class="tip">点遮罩、点关闭按钮、按 Esc 都会关闭；打开期间 body 滚动被锁定。</p>
    </section>

    <section>
      <h3>direction · 四个方向，size 按方向映射宽 / 高</h3>
      <div class="row">
        <u-button v-for="d of directions" :key="d" @click="open(d)">{{ d }}</u-button>
      </div>
      <u-drawer v-model="visible" :direction="dir" :size="320" :title="`${dir} 抽屉`">
        <p>左右方向 size 为宽度，上下方向为高度；数字按 px。</p>
      </u-drawer>
    </section>

    <section>
      <h3>show-close=false · 隐藏右上角关闭按钮，只留业务按钮</h3>
      <u-button @click="noClose = true">打开</u-button>
      <u-drawer v-model="noClose" title="无关闭按钮" :show-close="false">
        <p>
          关闭入口只留业务按钮；点遮罩或按 Esc 依然会关闭，需要彻底锁死再加 :close-on-esc="false"。
        </p>
        <u-button type="primary" @click="noClose = false">完成</u-button>
      </u-drawer>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UDrawer } from '@veltra/desktop'
import type { DrawerDirection } from '@veltra/desktop'
import { shallowRef } from 'vue'

const basic = shallowRef(false)
const noClose = shallowRef(false)
const visible = shallowRef(false)
const dir = shallowRef<DrawerDirection>('right')
const directions: DrawerDirection[] = ['left', 'right', 'top', 'bottom']

function open(d: DrawerDirection) {
  dir.value = d
  visible.value = true
}
</script>
