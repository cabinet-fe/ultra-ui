<template>
  <div class="demo">
    <section>
      <h3>函数式 API · contextmenu.pop 在鼠标位置弹出，点外部自动销毁</h3>
      <div class="row" style="flex-wrap: nowrap">
        <div :style="box" @contextmenu.prevent="pop">右键：多级菜单</div>
        <div :style="box" @contextmenu.prevent="popAsync">右键：异步项 1.5s</div>
      </div>
      <p class="tip">
        menus Teleport 到 body，不被 overflow 裁剪；callback 返回 Promise 时该项进入 loading。
      </p>
    </section>

    <section>
      <h3>组件形态 · mouse-position 定位 + v-if / @destroy 控制显隐</h3>
      <div :style="box" @contextmenu.prevent="open">右键打开</div>
      <u-contextmenu
        v-if="visible"
        :menus="menus"
        :mouse-position="pos"
        width="160"
        @destroy="visible = false"
      />
      <p class="tip">disabled 可传布尔或函数，函数形式每次打开时求值。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UContextmenu, contextmenu, message } from '@veltra/desktop'
import type { ContextmenuItem } from '@veltra/desktop'
import { Copy, Delete, Edit } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const box =
  'flex: 1; height: 100px; border: 1px dashed var(--u-border-color); line-height: 100px; text-align: center'
const visible = shallowRef(false)
const pos = shallowRef({ x: 0, y: 0 })
const at = (e: MouseEvent) => ({ x: e.clientX, y: e.clientY })

const menus: ContextmenuItem[] = [
  { label: '新建', icon: Edit, children: [{ label: '文档', callback: () => message('新建文档') }] },
  { label: '复制', icon: Copy, callback: () => message.success('已复制') },
  { label: '删除', icon: Delete, disabled: true }
]

const asyncMenus: ContextmenuItem[] = [
  { label: '刷新', callback: () => message('已刷新') },
  {
    label: '删除',
    callback: async () => {
      await new Promise((r) => setTimeout(r, 1500))
      message.success('删除完成')
    }
  }
]

function open(e: MouseEvent) {
  pos.value = at(e)
  visible.value = true
}

function pop(e: MouseEvent) {
  contextmenu.pop({ mousePosition: at(e), menus })
}

function popAsync(e: MouseEvent) {
  contextmenu.pop({ mousePosition: at(e), menus: asyncMenus })
}
</script>
