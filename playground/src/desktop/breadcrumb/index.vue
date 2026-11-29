<template>
  <div class="demo">
    <section>
      <h3>items · 有 href 渲染链接，无 href 触发 click，末级为当前页</h3>
      <u-breadcrumb :items="items" @click="onClick" />
      <p class="tip">末级默认不跳转、不触发 click（aria-current）；已点：{{ last }}</p>
    </section>

    <section>
      <h3>lastLinked · 末级也当链接渲染</h3>
      <u-breadcrumb :items="linked" last-linked />
      <p class="tip">lastLinked 只影响末级；href 为空的项仍是 click，不会跳转。</p>
    </section>

    <section>
      <h3>separator 插槽 · 自定义分隔符</h3>
      <u-breadcrumb :items="items">
        <template #separator>
          <u-icon :size="12"><ArrowRight /></u-icon>
        </template>
      </u-breadcrumb>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem } from '@veltra/desktop'
import { UBreadcrumb, UIcon } from '@veltra/desktop'
import { ArrowRight } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const items: BreadcrumbItem[] = [
  { title: '首页', href: '#/' },
  { title: '组件' },
  { title: '面包屑' }
]

const linked: BreadcrumbItem[] = [
  { title: '首页', href: '#/' },
  { title: '组件', href: '#/desktop/button/index' },
  { title: '面包屑', href: '#/desktop/breadcrumb/index' }
]

const last = shallowRef('无')

function onClick(item: BreadcrumbItem) {
  last.value = item.title
}
</script>
