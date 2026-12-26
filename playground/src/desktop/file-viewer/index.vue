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

// src 用字面量 URL：Vite 只能静态分析字面量，变量形式的 new URL 不会 emit 样本文件
const sampleFiles: FileViewerItem[] = [
  {
    id: 'xlsx',
    name: '2026年度集团经营与财务分析.xlsx',
    size: 241_973,
    src: new URL('./samples/2026年度集团经营与财务分析.xlsx', import.meta.url).href
  },
  {
    id: 'pdf',
    name: '2026年度经营审计与产品报告.pdf',
    size: 190_788,
    src: new URL('./samples/2026年度经营审计与产品报告.pdf', import.meta.url).href
  },
  {
    id: 'docx',
    name: '企业云平台项目技术方案.docx',
    size: 165_964,
    src: new URL('./samples/企业云平台项目技术方案.docx', import.meta.url).href
  },
  {
    id: 'ofd',
    name: 'invoice-2026.ofd',
    size: 50_948,
    src: new URL('./samples/invoice-2026.ofd', import.meta.url).href
  },
  {
    id: 'image',
    name: 'platform-poster.jpg',
    mime: 'image/jpeg',
    size: 296_061,
    src: new URL('./samples/platform-poster.jpg', import.meta.url).href
  },
  {
    id: 'video',
    name: 'product-launch.mp4',
    mime: 'video/mp4',
    size: 652_842,
    src: new URL('./samples/product-launch.mp4', import.meta.url).href
  },
  {
    id: 'csv',
    name: '2026Q4订单流水明细.csv',
    size: 25_704,
    src: new URL('./samples/2026Q4订单流水明细.csv', import.meta.url).href
  },
  {
    id: 'text',
    name: '架构与发版规范.md',
    size: 3_781,
    src: new URL('./samples/架构与发版规范.md', import.meta.url).href
  }
]

const files = shallowRef<FileViewerItem[]>([...sampleFiles])
const items = computed(() =>
  files.value.map((f) => ({
    label: f.id?.startsWith('local-')
      ? f.name
      : f.name.slice(f.name.lastIndexOf('.') + 1).toUpperCase(),
    value: f.id!
  }))
)
const active = ref('xlsx')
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
