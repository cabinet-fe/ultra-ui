<template>
  <div class="demo">
    <section>
      <h3>files + v-model · 切换示例或添加本地文件预览</h3>
      <div class="row" style="margin-bottom: 12px">
        <u-segment v-model="active" :items="items" />
        <u-file-picker multiple @pick="onPick">
          <u-button type="primary">添加本地文件</u-button>
        </u-file-picker>
      </div>
      <div style="height: 640px">
        <u-file-viewer v-model="active" :files="files" />
      </div>
      <p class="tip">
        高度写在外层容器上：组件根节点是 Teleport（inheritAttrs: false），class / style
        不透传。本地文件可直接传 File 作为 src（支持点击选择或拖到按钮上）。
      </p>
    </section>

    <section>
      <h3>#actions / rotatable · 顶栏自定义下载按钮与图片旋转</h3>
      <div class="row" style="margin-bottom: 12px">
        <u-switch v-model="rotatable" active-text="允许旋转" inactive-text="禁止旋转" />
        <span class="hint">图片支持 R 右旋 / Shift+R 左旋</span>
      </div>
      <div style="height: 520px">
        <u-file-viewer v-model="sampleId" :files="sampleFiles" :rotatable="rotatable">
          <template #actions="{ file }">
            <u-button size="small" @click="download(file)">下载</u-button>
          </template>
        </u-file-viewer>
      </div>
      <p class="tip">
        多文件自带侧栏折叠与窄屏抽屉，单文件自动收起；下载 / 打印等操作由 #actions 插槽按需注入。
      </p>
    </section>

    <section>
      <h3>v-model:open · 全屏悬浮工作台</h3>
      <div class="row">
        <u-button type="primary" @click="modalOpen = true">全屏打开</u-button>
        <span class="hint">{{ modalOpen ? '已打开' : '已关闭' }}</span>
      </div>
      <u-file-viewer v-model="modalActive" v-model:open="modalOpen" :files="sampleFiles" />
      <p class="tip">ESC 或点击外围 16px 留白关闭；内嵌模式右上角全屏按钮可无缝扩展。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FileViewerItem } from '@veltra/desktop'
import { UButton, UFilePicker, UFileViewer, USegment, USwitch } from '@veltra/desktop'
import { computed, ref, shallowRef } from 'vue'

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#7db9e8"/><text x="60" y="140" font-family="sans-serif" font-size="72" font-weight="700" fill="#1f2d3d">Ultra UI</text></svg>`

// src 用字面量 URL：Vite 只能静态分析字面量，变量形式的 new URL 不会 emit 样本文件
const sampleFiles: FileViewerItem[] = [
  {
    id: 'image',
    name: 'demo.svg',
    kind: 'image',
    size: 18_432,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`
  },
  {
    id: 'pdf',
    name: 'ebook-32p.pdf',
    kind: 'pdf',
    size: 1_284_096,
    src: new URL('./samples/ebook-32p.pdf', import.meta.url).href
  },
  {
    id: 'ofd',
    name: 'invoice-2024.ofd',
    kind: 'ofd',
    size: 642_048,
    src: new URL('./samples/invoice-2024.ofd', import.meta.url).href
  }
]

const files = shallowRef<FileViewerItem[]>([...sampleFiles])
const items = computed(() => files.value.map((f) => ({ label: f.name, value: f.id! })))
const active = ref('image')
const sampleId = ref('image')
const modalOpen = ref(false)
const modalActive = ref('pdf')
const rotatable = ref(true)

function download(file?: FileViewerItem) {
  if (!file || typeof file.src !== 'string') return
  const a = document.createElement('a')
  a.href = file.src
  a.download = file.name
  a.click()
}

let localSeq = 0

function onPick(picked: File[]) {
  if (!picked.length) return
  const added: FileViewerItem[] = picked.map((f) => ({
    id: `local-${++localSeq}`,
    name: f.name,
    src: f,
    size: f.size,
    mime: f.type
  }))
  files.value = [...files.value, ...added]
  active.value = added[0]!.id!
}
</script>
