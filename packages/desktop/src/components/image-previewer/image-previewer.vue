<template>
  <Teleport to="body" :disabled="!modal">
    <transition :name="modal ? 'fade-scale' : ''">
      <div v-if="!modal || open" :class="[cls.b, bem.is('modal', modal)]">
        <div
          ref="stage"
          :class="[
            cls.e('stage'),
            bem.is('pannable', scale > 1),
            bem.is('dragging', isDragging),
            bem.is('wheeling', isWheeling)
          ]"
          v-bind="attrs"
          @mousedown.self="onBackdropMousedown"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerEnd"
          @pointercancel="onPointerEnd"
          @wheel="onWheel"
          @dblclick="onDblclick"
        >
          <img
            v-if="url"
            :src="url"
            :alt="alt ?? '图片预览'"
            draggable="false"
            :style="{ transform: `rotate(${rotation}deg)` }"
            @dragstart.prevent
            @load="loading = false"
            @error="onImgError"
          />
          <div v-if="loading" :class="cls.e('loading')">加载中…</div>
          <div v-else-if="failed" :class="cls.e('loading')">图片加载失败</div>
        </div>

        <template v-if="modal">
          <button
            :class="cls.e('close')"
            type="button"
            aria-label="关闭"
            title="关闭"
            @click="close"
          >
            <u-icon :size="18">
              <Close />
            </u-icon>
          </button>
          <PreviewDock
            tone="dark"
            :zoom="scale"
            :rotatable="rotatable"
            :reset-disabled="resetDisabled"
            @zoom-in="zoomIn"
            @zoom-out="zoomOut"
            @reset="resetZoom"
            @rotate-left="rotateLeft"
            @rotate-right="rotateRight"
          />
        </template>
      </div>
    </transition>
  </Teleport>
</template>

<script lang="ts" setup>
import './style'
import { Close } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, onBeforeUnmount, ref, shallowRef, useAttrs, useTemplateRef, watch } from 'vue'

import type {
  ImagePreviewerEmits,
  ImagePreviewerExposed,
  ImagePreviewerProps
} from '../../types/image-previewer'
import { ZOOM_STEP, clampZoom, toBlobUrl } from '../file-viewer/helper'
import { UIcon } from '../icon'
import PreviewDock from './preview-dock.vue'

// 根为 Teleport，无 fallthrough 落点：attrs（含宿主 class）由内层预览面承接
defineOptions({ name: 'UImagePreviewer', inheritAttrs: false })

const {
  src,
  alt,
  mime,
  modal = true,
  closeOnClickBackdrop = true,
  closeOnEsc = true,
  rotatable = true
} = defineProps<ImagePreviewerProps>()

const emit = defineEmits<ImagePreviewerEmits>()

const cls = bem('image-previewer')
const attrs = useAttrs()

const stage = useTemplateRef<HTMLDivElement>('stage')

const open = defineModel<boolean>('open', { default: true })

const url = shallowRef<string>('')
const loading = ref(false)
const failed = ref(false)

/** 缩放级别；缩放入口统一经 setScale 收敛到 [ZOOM_MIN, ZOOM_MAX] */
const scale = ref(1)
/** 连续旋转角度（不取模）：270° → 360° 顺滑续转，不反向绕 270° */
const rotation = ref(0)
/** 拖拽起止各写一次，仅驱动 grabbing 光标 */
const isDragging = ref(false)
/** ctrl+wheel 连续缩放期间置位：stage 禁用 transform 过渡保证逐档跟手 */
const isWheeling = ref(false)

const resetDisabled = computed(() => Math.abs(scale.value - 1) < 0.02 && rotation.value % 360 === 0)

let panState:
  | { pointerId: number; startX: number; startY: number; originX: number; originY: number }
  | undefined
let offsetX = 0
let offsetY = 0

/** transform 唯一写入口：直接写预览面 style，绕开响应式 */
function applyTransform() {
  const el = stage.value
  if (!el) return
  el.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale.value})`
}

function setScale(value: number) {
  scale.value = clampZoom(value)
  if (scale.value <= 1) {
    // 未放大时不允许平移，offset 归零
    offsetX = 0
    offsetY = 0
  }
  applyTransform()
  emit('zoom-change', scale.value)
}

function zoomIn() {
  setScale(scale.value + ZOOM_STEP)
}

function zoomOut() {
  setScale(scale.value - ZOOM_STEP)
}

function resetZoom() {
  setScale(1)
  if (rotation.value !== 0) {
    rotation.value = 0
    emit('rotate-change', 0)
  }
}

function rotateLeft() {
  rotation.value -= 90
  emit('rotate-change', rotation.value)
}

function rotateRight() {
  rotation.value += 90
  emit('rotate-change', rotation.value)
}

defineExpose<ImagePreviewerExposed>({ zoomIn, zoomOut, resetZoom, rotateLeft, rotateRight })

function onPointerDown(e: PointerEvent) {
  if (scale.value <= 1 || e.button !== 0) return
  panState = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    originX: offsetX,
    originY: offsetY
  }
  isDragging.value = true
  stage.value?.setPointerCapture(e.pointerId)
  e.preventDefault()
}

function onPointerMove(e: PointerEvent) {
  if (!panState || panState.pointerId !== e.pointerId) return
  offsetX = panState.originX + e.clientX - panState.startX
  offsetY = panState.originY + e.clientY - panState.startY
  applyTransform()
}

function onPointerEnd(e: PointerEvent) {
  if (!panState || panState.pointerId !== e.pointerId) return
  const el = stage.value
  if (el?.hasPointerCapture(e.pointerId)) {
    el.releasePointerCapture(e.pointerId)
  }
  panState = undefined
  isDragging.value = false
}

/** wheel 序列防抖计时：滚动停止约一个 fast 过渡时长后恢复过渡 */
let wheelStopTimer: ReturnType<typeof setTimeout> | undefined

function onWheel(e: WheelEvent) {
  if (!(e.ctrlKey || e.metaKey)) return
  e.preventDefault()
  // 连续缩放档位间不做过渡（每档 0.15s 过渡叠加会迟滞）；停止滚动后再恢复
  if (!isWheeling.value) isWheeling.value = true
  clearTimeout(wheelStopTimer)
  wheelStopTimer = setTimeout(() => {
    isWheeling.value = false
    wheelStopTimer = undefined
  }, 150)
  setScale(scale.value + (e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP))
}

function onDblclick() {
  // 双击只切换 100% ↔ 200% 缩放，保留用户当前的旋转角度
  setScale(scale.value === 1 ? 2 : 1)
}

function onBackdropMousedown() {
  if (!modal) return
  if (closeOnClickBackdrop === false) return
  // 放大后空白区域是平移热区，不作为关闭入口
  if (scale.value > 1) return
  close()
}

function close() {
  if (!modal) return
  open.value = false
  emit('close')
}

/** 键盘快捷键跳过这些元素，避免打断输入 */
const SKIP_KEY_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

function handleWindowKeydown(e: KeyboardEvent) {
  if (!modal || !open.value) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const el = e.target as HTMLElement | null
  if (el && (el.isContentEditable || SKIP_KEY_TAGS.has(el.tagName))) return

  if (e.key === 'Escape') {
    if (closeOnEsc === false) return
    e.stopPropagation()
    close()
    return
  }

  let action: (() => void) | undefined
  if (e.key === '+' || e.key === '=') action = zoomIn
  else if (e.key === '-') action = zoomOut
  else if (e.key === '0') action = resetZoom
  else if (rotatable && e.key === 'r') action = rotateRight
  else if (rotatable && e.key === 'R') action = rotateLeft

  if (action) {
    e.preventDefault()
    action()
  }
}

let revoke: (() => void) | undefined

function load() {
  if (src === undefined || src === null) {
    revoke?.()
    revoke = undefined
    url.value = ''
    loading.value = false
    failed.value = false
    return
  }
  loading.value = true
  failed.value = false
  revoke?.()
  const r = toBlobUrl(src, mime)
  url.value = r.url
  revoke = r.revoke
  setScale(1)
  if (rotation.value !== 0) {
    rotation.value = 0
    emit('rotate-change', 0)
  }
}

function onImgError(e: Event) {
  loading.value = false
  failed.value = true
  emit('error', e)
}

watch(
  () => src,
  () => load(),
  { immediate: true }
)

let previousBodyOverflow = ''
let isBodyLocked = false

function lockBody() {
  if (isBodyLocked || typeof document === 'undefined') return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  isBodyLocked = true
}

function unlockBody() {
  if (!isBodyLocked || typeof document === 'undefined') return
  document.body.style.overflow = previousBodyOverflow
  isBodyLocked = false
}

watch(
  [() => modal, open],
  ([modalOpen, openNow], _, onCleanup) => {
    // 依赖重跑前与作用域销毁时统一解锁 + 摘除 keydown 监听
    onCleanup(() => {
      unlockBody()
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleWindowKeydown, true)
      }
    })
    if (modalOpen && openNow) {
      lockBody()
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', handleWindowKeydown, true)
      }
    } else {
      unlockBody()
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearTimeout(wheelStopTimer)
  revoke?.()
  url.value = ''
})
</script>
