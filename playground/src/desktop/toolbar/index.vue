<template>
  <div class="demo">
    <section>
      <h3>items / magnify · 横向胶囊与 Dock 放大</h3>
      <div
        class="row"
        style="
          padding: 16px;
          border-radius: 12px;
          background: linear-gradient(90deg, #93c5fd, #f9a8d4);
        "
      >
        <u-toolbar :items="dockItems" magnify @click="lastKey = $event.key" />
        <span class="hint">最近点击：{{ lastKey }}</span>
      </div>
      <p class="tip">用 '|' 插入分隔线；毛玻璃随全局主题配置生效。</p>
    </section>

    <section>
      <h3>direction / shadow · 图文、禁用与纯图标纵排</h3>
      <div class="row">
        <u-toolbar :items="editItems" size="small" :shadow="false" @click="lastKey = $event.key" />
        <u-toolbar :items="dockItems" direction="vertical" @click="lastKey = $event.key" />
      </div>
      <p class="tip">纵向自动隐藏文字并转为 Tooltip。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UToolbar, type ToolbarEntry } from '@veltra/desktop'
import { Copy, Delete, Edit, House, Message, Setting } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const lastKey = shallowRef('无')

const dockItems: ToolbarEntry[] = [
  { key: 'home', icon: House, tip: '首页' },
  { key: 'mail', icon: Message, tip: '消息' },
  '|',
  { key: 'setting', icon: Setting, tip: '设置' }
]

const editItems: ToolbarEntry[] = [
  { key: 'edit', icon: Edit, label: '编辑' },
  { key: 'copy', icon: Copy, label: '复制' },
  '|',
  { key: 'delete', icon: Delete, tip: '删除', disabled: true }
]
</script>
