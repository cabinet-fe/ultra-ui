<template>
  <div class="demo">
    <section>
      <h3>files + v-model · 在图片 / PDF / OFD 之间切换预览</h3>
      <u-segment v-model="active" :items="items" style="margin-bottom: 12px" />
      <div style="height: 640px">
        <u-file-viewer v-model="active" :files="files" />
      </div>
      <p class="tip">
        高度写在外层容器上：组件根节点是 Teleport（inheritAttrs: false），class / style 不透传。
      </p>
    </section>

    <section>
      <h3>sidebar-width / downloadable · 隐藏侧栏与下载按钮</h3>
      <div style="height: 520px">
        <u-file-viewer
          v-model="pdfId"
          :files="files"
          :sidebar-width="false"
          :downloadable="false"
        />
      </div>
      <p class="tip">
        内嵌模式有 520px 最小高度；传 open（v-model:open）则进入全屏模态，ESC 或点背景关闭。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FileViewerItem } from '@veltra/desktop'
import { UFileViewer, USegment } from '@veltra/desktop'
import { ref } from 'vue'

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#7db9e8"/><text x="60" y="140" font-family="sans-serif" font-size="72" font-weight="700" fill="#1f2d3d">Ultra UI</text></svg>`

// src 用字面量 URL：Vite 只能静态分析字面量，变量形式的 new URL 不会 emit 样本文件
const files: FileViewerItem[] = [
  {
    id: 'image',
    name: 'demo.svg',
    kind: 'image',
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`
  },
  {
    id: 'pdf',
    name: 'ebook-32p.pdf',
    kind: 'pdf',
    src: new URL('./samples/ebook-32p.pdf', import.meta.url).href
  },
  {
    id: 'ofd',
    name: 'invoice-2024.ofd',
    kind: 'ofd',
    src: new URL('./samples/invoice-2024.ofd', import.meta.url).href
  }
]

const items = [
  { label: '图片', value: 'image' },
  { label: 'PDF', value: 'pdf' },
  { label: 'OFD', value: 'ofd' }
]
const active = ref('image')
const pdfId = ref('pdf')
</script>
