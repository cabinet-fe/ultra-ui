<template>
  <div class="demo">
    <section>
      <h3>基础用法 · trigger 插槽是触发元素，content 插槽是浮层内容</h3>
      <div class="row">
        <u-dropdown width="160px">
          <template #trigger>
            <u-button>hover 悬停</u-button>
          </template>
          <template #content>
            <ul style="margin: 0; padding: 8px 12px">
              <li>个人信息</li>
              <li>账号设置</li>
              <li>退出登录</li>
            </ul>
          </template>
        </u-dropdown>
      </div>
      <p class="tip">
        trigger 默认 hover；浮层 Teleport 到 popper 容器，不会被父级 overflow 裁剪。
      </p>
    </section>

    <section>
      <h3>trigger="click" · 点击切换，点外部关闭</h3>
      <u-dropdown trigger="click" width="160px">
        <template #trigger>
          <u-button>点击展开</u-button>
        </template>
        <template #content>
          <ul style="margin: 0; padding: 8px 12px">
            <li>复制</li>
            <li>重命名</li>
          </ul>
        </template>
      </u-dropdown>
    </section>

    <section>
      <h3>虚拟触发 · trigger="custom" + ref.open({ trigger }) 指定锚点</h3>
      <div class="row">
        <u-button @click="dropdown?.open({ trigger: anchorEl })">在此文本处弹出</u-button>
        <u-button @click="dropdown?.close()">关闭</u-button>
        <span ref="anchorEl">锚点文本</span>
      </div>
      <u-dropdown ref="dropdown" trigger="custom" width="180px">
        <template #content>
          <div style="padding: 8px 12px">内容锚定在 open 时传入的 DOM 上</div>
        </template>
      </u-dropdown>
      <p class="tip">trigger="custom" 不绑定任何内置事件，显隐完全由 ref 的 open / close 控制。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UDropdown } from '@veltra/desktop'
import type { DropdownExposed } from '@veltra/desktop'
import { useTemplateRef } from 'vue'

const dropdown = useTemplateRef<DropdownExposed>('dropdown')
const anchorEl = useTemplateRef<HTMLSpanElement>('anchorEl')
</script>
