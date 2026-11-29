<template>
  <div class="demo">
    <section>
      <h3>基础裁剪 · 拖动选区、滚轮缩放、工具栏旋转 / 翻转</h3>
      <u-image-cropper :src="sample" style="height: 320px" @crop-change="onCropChange" />
      <p class="tip">{{ log }}</p>
    </section>

    <section>
      <h3>aspect-ratio · 固定比例 + 输出结果</h3>
      <u-image-cropper ref="ratioCropper" :src="sample" :aspect-ratio="1" style="height: 320px" />
      <div class="row" style="margin-top: 12px">
        <u-button type="primary" @click="exportResult">获取裁剪结果</u-button>
        <img v-if="result" :src="result" alt="裁剪结果" style="height: 48px; border-radius: 4px" />
        <span class="hint">{{
          result ? `${result.length} 字符的 dataURL` : '点击按钮调用 getResult()'
        }}</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ImageCropperChangePayload, ImageCropperExposed } from '@veltra/desktop'
import { UButton, UImageCropper } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

// 内联 SVG 示例图，避免演示页依赖外部图片
const sample = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600"><rect width="960" height="600" fill="#7db9e8"/><circle cx="760" cy="140" r="70" fill="#ffd666"/><path d="M0 600 260 260 520 600z" fill="#5b8c5a"/><path d="M380 600 660 220 960 600z" fill="#40704a"/><text x="60" y="130" font-family="sans-serif" font-size="64" font-weight="700" fill="#1f2d3d">Ultra UI</text></svg>'
)}`

const log = shallowRef('选区变化会触发 crop-change')
const ratioCropper = useTemplateRef<ImageCropperExposed>('ratioCropper')
const result = shallowRef('')

function onCropChange({ selection }: ImageCropperChangePayload) {
  log.value = `选区 ${Math.round(selection.width)}×${Math.round(selection.height)} @ (${Math.round(selection.x)}, ${Math.round(selection.y)})`
}

async function exportResult() {
  try {
    // 图片未加载 / 跨域污染画布时 Promise 拒绝，不会静默返回空结果
    result.value = (await ratioCropper.value?.getResult())?.base64 ?? ''
  } catch {
    result.value = ''
  }
}
</script>
