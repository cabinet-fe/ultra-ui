<template>
  <div class="demo">
    <section>
      <h3>基础用法 · groups 分组，每组 children 渲染为一级叶子，current-path 高亮</h3>
      <u-group-nav
        :groups="groups"
        :current-path="currentPath"
        style="width: 240px; height: 420px"
        @item-click="onClick"
      />
      <p class="tip">点击回传 NavItem（当前：{{ currentPath }}）；disabled 项不触发 item-click。</p>
    </section>

    <section>
      <h3>更深嵌套会被舍弃 · 孙子项不渲染，「角色管理」本身作为叶子出现</h3>
      <u-group-nav :groups="nested" style="width: 240px; height: 200px" />
      <p class="tip">需要多级层级请用 UNav / UDualNav。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UGroupNav } from '@veltra/desktop'
import type { GroupNavGroup, NavItem } from '@veltra/desktop'
import { Cart, HouseFilled, Lock, Setting } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const currentPath = shallowRef('/home')

const groups: GroupNavGroup[] = [
  { title: '概览', children: [{ title: '首页', icon: HouseFilled, path: '/home' }] },
  {
    title: '业务中心',
    children: [
      { title: '功能模块', path: '/modules' },
      { title: '数据字典', icon: Cart, path: '/dict' }
    ]
  },
  {
    title: '系统设置',
    children: [
      { title: '基础设置', icon: Setting, path: '/settings/basic' },
      { title: '安全设置', icon: Lock, path: '/settings/security', disabled: true }
    ]
  }
]

const nested: GroupNavGroup[] = [
  {
    title: '业务中心',
    children: [
      { title: '角色管理', path: '/role', children: [{ title: '角色列表', path: '/role/list' }] }
    ]
  }
]

function onClick(item: NavItem) {
  currentPath.value = item.path
}
</script>
