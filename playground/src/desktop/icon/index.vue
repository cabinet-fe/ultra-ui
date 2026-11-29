<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 图标经默认插槽传入，尺寸与颜色跟随文字</h3>
      <div class="row">
        <u-icon><Search /></u-icon>
        <u-icon><Bell /></u-icon>
        <u-icon><Setting /></u-icon>
        <u-icon><User /></u-icon>
        <u-icon><Star /></u-icon>
        <u-icon><Delete /></u-icon>
      </div>
      <p class="tip">不传 size 时字号为 1em，颜色走 currentColor，可直接放进按钮/标签文案里。</p>
    </section>

    <section>
      <h3>size · 数字按 px 处理，也接受带单位的字符串</h3>
      <div class="row">
        <u-icon v-for="size of [12, 16, 20, 28, 36]" :key="size" :size="size">
          <Search />
        </u-icon>
        <u-icon size="48px"><Search /></u-icon>
      </div>
    </section>

    <section>
      <h3>颜色 · 由父级 color 继承</h3>
      <div class="row">
        <span style="color: var(--u-color-primary)"
          ><u-icon :size="24"><Search /></u-icon
        ></span>
        <span style="color: var(--u-color-success)"
          ><u-icon :size="24"><Check /></u-icon
        ></span>
        <span style="color: var(--u-color-warning)"
          ><u-icon :size="24"><Bell /></u-icon
        ></span>
        <span style="color: var(--u-color-danger)"
          ><u-icon :size="24"><Delete /></u-icon
        ></span>
      </div>
    </section>

    <section>
      <h3>loading · UIcon 没有 loading 属性，靠 is-loading 类旋转</h3>
      <div class="row">
        <u-icon :size="24" :class="{ 'is-loading': spinning }"><Loading /></u-icon>
        <u-button size="small" @click="spinning = !spinning">切换旋转</u-button>
      </div>
      <p class="tip">旋转加在图标容器上，与图标本身无关；静态图标不加类即可。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UIcon } from '@veltra/desktop'
import { Bell, Check, Delete, Loading, Search, Setting, Star, User } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const spinning = shallowRef(true)
</script>
