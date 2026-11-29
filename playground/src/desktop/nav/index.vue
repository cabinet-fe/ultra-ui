<template>
  <div class="demo">
    <section>
      <h3>基础用法 · menus 树 + current-path，children 自动折叠展开</h3>
      <u-nav
        :menus="menus"
        :current-path="currentPath"
        style="width: 260px; height: 300px"
        @item-click="currentPath = $event.path"
      />
      <p class="tip">current-path 命中子项时祖先自动展开；当前：{{ currentPath }}</p>
    </section>

    <section>
      <h3>collapsed · 收起为图标栏，宽度由外部控制</h3>
      <u-nav
        :menus="menus"
        collapsed
        :current-path="currentPath"
        style="width: 64px; height: 300px"
      />
      <p class="tip">nav 自身不设宽高，收起态需要外层给 64px 左右宽度。</p>
    </section>

    <section>
      <h3>expose · expandAll / collapseAll 手动控制展开层级</h3>
      <div class="row">
        <u-button size="small" @click="navRef?.expandAll()">expandAll</u-button>
        <u-button size="small" @click="navRef?.collapseAll()">collapseAll</u-button>
      </div>
      <u-nav ref="navRef" :menus="menus" style="width: 260px; height: 240px" />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UNav } from '@veltra/desktop'
import type { NavExposed, NavItem } from '@veltra/desktop'
import { Cart, HouseFilled, Lock, UserGroup } from '@veltra/icons/normal'
import { shallowRef, useTemplateRef } from 'vue'

const navRef = useTemplateRef<NavExposed>('navRef')
const currentPath = shallowRef('/modules')

const menus: NavItem[] = [
  { title: '首页', icon: HouseFilled, path: '/' },
  { title: '功能模块', icon: UserGroup, path: '/modules' },
  { title: '数据字典', icon: Cart, path: '/dict' },
  {
    title: '角色管理',
    icon: Lock,
    path: '/role',
    children: [
      { title: '角色列表', path: '/role/list' },
      {
        title: '权限配置',
        path: '/role/permission',
        children: [{ title: '菜单权限', path: '/role/permission/menu' }]
      }
    ]
  }
]
</script>
