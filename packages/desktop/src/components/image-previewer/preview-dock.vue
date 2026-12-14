<template>
  <div :class="[cls.e('toolbar'), tone === 'dark' ? cls.em('toolbar', 'dark') : undefined]">
    <template v-if="page && page.total > 1">
      <span :class="cls.e('page-info')">{{ page.current }} / {{ page.total }}</span>
      <span v-if="zoomable || rotatable" :class="cls.e('divider')" />
    </template>
    <template v-if="zoomable">
      <button
        :class="cls.e('tool')"
        type="button"
        :disabled="zoom <= ZOOM_MIN"
        aria-label="缩小"
        title="缩小 (-)"
        @click="emit('zoom-out')"
      >
        <u-icon :size="15">
          <ZoomOut />
        </u-icon>
      </button>
      <button
        :class="cls.e('zoom-value')"
        type="button"
        aria-label="重置视图"
        title="重置视图 (0)"
        :disabled="resetDisabled"
        @click="emit('reset')"
      >
        {{ zoomPercent }}
      </button>
      <button
        :class="cls.e('tool')"
        type="button"
        :disabled="zoom >= ZOOM_MAX"
        aria-label="放大"
        title="放大 (+)"
        @click="emit('zoom-in')"
      >
        <u-icon :size="15">
          <ZoomIn />
        </u-icon>
      </button>
    </template>
    <template v-if="rotatable">
      <span v-if="zoomable" :class="cls.e('divider')" />
      <button
        :class="cls.e('tool')"
        type="button"
        aria-label="向左旋转"
        title="向左旋转 (Shift+R)"
        @click="emit('rotate-left')"
      >
        <u-icon :size="15">
          <RotateLeft />
        </u-icon>
      </button>
      <button
        :class="cls.e('tool')"
        type="button"
        aria-label="向右旋转"
        title="向右旋转 (R)"
        @click="emit('rotate-right')"
      >
        <u-icon :size="15">
          <RotateRight />
        </u-icon>
      </button>
    </template>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { RotateLeft, RotateRight, ZoomIn, ZoomOut } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import { ZOOM_MAX, ZOOM_MIN } from '../file-viewer/helper'
import { UIcon } from '../icon'

defineOptions({ name: 'UImagePreviewerDock' })

const {
  zoomable = true,
  zoom = 1,
  rotatable = false,
  resetDisabled = false,
  page = null,
  tone = 'glass'
} = defineProps<{
  /** 显示缩放控件与百分比回显 */
  zoomable?: boolean
  /** 当前缩放级别（1 = 100%） */
  zoom?: number
  /** 显示左/右旋转按钮 */
  rotatable?: boolean
  /** 缩放与旋转均处于初始态时禁用重置 */
  resetDisabled?: boolean
  /** 多页文档页码 */
  page?: { current: number; total: number } | null
  /** glass 走主题毛玻璃（file-viewer），dark 供 lightbox 深色遮罩使用 */
  tone?: 'glass' | 'dark'
}>()

const emit = defineEmits<{
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'reset'): void
  (e: 'rotate-left'): void
  (e: 'rotate-right'): void
}>()

const cls = bem('image-previewer')

const zoomPercent = computed(() => `${Math.round(zoom * 100)}%`)
</script>
