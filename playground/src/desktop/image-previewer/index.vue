<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model:open 控制 lightbox，src 支持 URL / File / Blob</h3>
      <div class="row">
        <u-button type="primary" @click="open = true">打开预览</u-button>
        <u-file-picker accept="image/*" @pick="pick">
          <u-button>选择本地图片</u-button>
        </u-file-picker>
        <u-switch v-model="rotatable" active-text="允许旋转" inactive-text="禁止旋转" />
      </div>
      <p class="tip">
        Ctrl/⌘+滚轮与工具按钮缩放、双击 100%/200% 切换、放大后拖拽平移；旋转按钮左右各 90°，R 右旋 /
        Shift+R 左旋，0 一键复位缩放与角度。
      </p>
    </section>

    <section>
      <h3>关闭策略 · close-on-esc / close-on-click-backdrop 分别控制</h3>
      <div class="stack">
        <u-button @click="openWith(false, true)">禁用 Esc，保留点遮罩关闭</u-button>
        <u-button @click="openWith(false, false)">只能点右上角关闭</u-button>
      </div>
    </section>

    <section>
      <h3>:modal="false" · 原位内嵌渲染纯预览面，交给宿主自组框架</h3>
      <div style="position: relative; height: 180px">
        <u-image-previewer :modal="false" :src="src" alt="示例图片" />
      </div>
      <p class="tip">
        内嵌模式根节点 display: contents，预览面绝对定位铺满宿主，宿主需自带 position 与高度。
      </p>
    </section>

    <u-image-previewer
      v-model:open="open"
      :src="src"
      :rotatable="rotatable"
      :close-on-esc="escClose"
      :close-on-click-backdrop="backdropClose"
      @error="message.error('图片加载失败')"
    />
  </div>
</template>

<script lang="ts" setup>
import { UButton, UFilePicker, UImagePreviewer, USwitch, message } from '@veltra/desktop'
import { shallowRef } from 'vue'

const src = shallowRef<string | File>(
  `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="#38bdf8"/><circle cx="520" cy="90" r="40" fill="#fde68a"/><path d="M0 400 L200 160 L400 400Z" fill="#1e293b"/></svg>'
  )}`
)
const open = shallowRef(false)
const rotatable = shallowRef(true)
const escClose = shallowRef(true)
const backdropClose = shallowRef(true)

function openWith(esc: boolean, backdrop: boolean) {
  escClose.value = esc
  backdropClose.value = backdrop
  open.value = true
}

function pick(files: File[]) {
  if (!files[0]) return
  src.value = files[0]
  open.value = true
}
</script>
