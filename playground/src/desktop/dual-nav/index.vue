<template>
  <div class="demo">
    <section>
      <h3>基础用法 · menus 应用列表，左轨图标 + 右栏子菜单</h3>
      <u-dual-nav
        :menus="menus"
        :current-path="currentPath"
        style="width: 320px; height: 380px"
        @item-click="currentPath = $event.path"
      />
      <p class="tip">
        有 children 的根项在右栏展开子菜单，无 children 则展示自身；item-click 回传叶子项。当前：{{
          currentPath
        }}
      </p>
    </section>

    <section>
      <h3>rail-variant="labeled" · 左轨图标下显示名称</h3>
      <u-dual-nav
        :menus="menus"
        rail-variant="labeled"
        :current-path="currentPath"
        style="width: 340px; height: 300px"
        @item-click="currentPath = $event.path"
      />
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { DualNavRootItem } from '@veltra/desktop'
import { UDualNav } from '@veltra/desktop'
import { Cart, HouseFilled, Setting } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const currentPath = shallowRef('/workbench')

const menus: DualNavRootItem[] = [
  {
    title: '工作台',
    icon: HouseFilled,
    path: '/workbench',
    description: '个人待办与快捷入口',
    children: [{ title: '待办事项', path: '/workbench/todo' }]
  },
  {
    title: '业务中心',
    icon: Cart,
    path: '/business',
    description: '业务模块与权限管理',
    children: [
      { title: '功能模块', path: '/business/modules' },
      { title: '数据字典', path: '/business/dict' }
    ]
  },
  { title: '系统设置', icon: Setting, path: '/settings', description: '系统参数与安全策略' }
]
</script>
