<template>
  <UImagePreviewer
    ref="previewer"
    :class="cls.e('image')"
    :src="file.src"
    :alt="file.name"
    :mime="file.mime"
    :modal="false"
    :rotatable="rotatable"
    @zoom-change="onZoomChange"
    @rotate-change="onRotateChange"
    @error="onError"
  />
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { useTemplateRef } from 'vue'

import type { FileViewerItem } from '../../../types/file-viewer'
import type { ImagePreviewerExposed } from '../../../types/image-previewer'
import UImagePreviewer from '../../image-previewer/image-previewer.vue'

defineOptions({ name: 'UFileViewerImagePreviewer' })

const { rotatable = true } = defineProps<{ file: FileViewerItem; rotatable?: boolean }>()

const emit = defineEmits<{
  (e: 'error', err: unknown): void
  (e: 'zoom-change', level: number): void
  (e: 'rotate-change', angle: number): void
}>()

const cls = bem('file-viewer')

// 缩放 / 旋转命令转发给内嵌预览面，file-viewer 工具栏经本 expose 驱动
const previewer = useTemplateRef<ImagePreviewerExposed>('previewer')

function zoomIn() {
  previewer.value?.zoomIn()
}

function zoomOut() {
  previewer.value?.zoomOut()
}

function resetZoom() {
  previewer.value?.resetZoom()
}

function rotateLeft() {
  previewer.value?.rotateLeft()
}

function rotateRight() {
  previewer.value?.rotateRight()
}

function onZoomChange(level: number) {
  emit('zoom-change', level)
}

function onRotateChange(angle: number) {
  emit('rotate-change', angle)
}

function onError(err: unknown) {
  emit('error', err)
}

defineExpose({ zoomIn, zoomOut, resetZoom, rotateLeft, rotateRight })
</script>
