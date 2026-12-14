<template>
  <Teleport to="body" :disabled="!isOverlay">
    <transition :name="isModal ? 'u-file-viewer-modal' : ''">
      <div
        v-if="!isModal || openModel"
        ref="rootRef"
        :class="[cls.b, bem.is('modal', isOverlay)]"
        :tabindex="isOverlay ? -1 : 0"
        @mousedown.self="handleBackdropMousedown"
        @keydown="handleRootKeydown"
      >
        <div
          v-if="isOverlay"
          :class="cls.e('backdrop')"
          @mousedown.self="handleBackdropMousedown"
        />
        <div :class="cls.e('inner')">
          <div
            v-if="hasSidebar && isNarrow && sidebarOpen"
            :class="cls.e('sidebar-mask')"
            @mousedown="closeSidebar"
          />
          <div v-if="hasSidebar" :class="[cls.e('sidebar'), bem.is('collapsed', !sidebarOpen)]">
            <aside ref="sidebarRef" :class="cls.e('sidebar-panel')">
              <header :class="cls.e('sidebar-head')">
                <span>文件</span>
                <span :class="cls.e('sidebar-count')">{{ normalizedFiles.length }}</span>
              </header>
              <u-scroll tag="ul" :class="cls.e('list')">
                <li
                  v-for="f in normalizedFiles"
                  :key="f.id"
                  :class="[cls.e('item'), bem.is('active', f.id === activeId)]"
                  :title="f.name"
                  @click="selectItem(f.id)"
                >
                  <span :class="[cls.e('badge'), cls.em('badge', f.kind), cls.e('item-kind')]">
                    {{ FILE_VIEWER_KIND_LABEL[f.kind] }}
                  </span>
                  <span :class="cls.e('item-meta')">
                    <span :class="cls.e('item-name')">{{ f.name }}</span>
                    <span v-if="f.size != null" :class="cls.e('item-size')">
                      {{ formatBytes(f.size) }}
                    </span>
                  </span>
                </li>
              </u-scroll>
            </aside>
          </div>

          <section :class="cls.e('stage')">
            <UFileViewerToolbar
              :file="activeFile"
              :index-label="activeIndexLabel"
              :multi="normalizedFiles.length > 1"
              :has-prev="hasPrev"
              :has-next="hasNext"
              :sidebar-toggle="hasSidebar"
              :sidebar-open="sidebarOpen"
              :modal="isModal"
              :fullscreen="isFullscreen"
              @prev="prev"
              @next="next"
              @toggle-sidebar="toggleSidebar"
              @toggle-fullscreen="toggleFullscreen"
              @close="handleClose"
            >
              <template #actions><slot name="actions" :file="activeFile" /></template>
            </UFileViewerToolbar>
            <div :class="cls.e('body')">
              <transition name="u-file-viewer-fade" mode="out-in">
                <div v-if="activeFile" :key="activeFile.id" :class="cls.e('viewport')">
                  <component
                    :is="PreviewerMap[activeFile.kind]"
                    ref="previewerRef"
                    :file="activeFile"
                    :resource-url="activeFile.kind === 'pdf' ? pdfResourceUrl : undefined"
                    :max-rows="sheetMaxRows"
                    :rotatable="activeFile.kind === 'image' ? rotatable : undefined"
                    @error="handleChildError"
                    @zoom-change="previewerZoomLevel = $event"
                    @rotate-change="previewerRotation = $event"
                    @page-change="pageInfo = $event"
                  />
                </div>
                <div v-else :class="cls.e('empty')">
                  <u-empty text="暂无可预览文件" />
                </div>
              </transition>
              <PreviewDock
                v-if="dockVisible"
                :zoom="previewerZoomLevel"
                :zoomable="isZoomable"
                :rotatable="isRotatable"
                :reset-disabled="isTransformReset"
                :page="pageInfo"
                @zoom-in="zoomIn"
                @zoom-out="zoomOut"
                @reset="resetTransform"
                @rotate-left="rotateLeft"
                @rotate-right="rotateRight"
              />
            </div>
          </section>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  useTemplateRef,
  watch
} from 'vue'

import type {
  _FileViewerExposed,
  FileViewerEmits,
  FileViewerKind,
  FileViewerNormalizedItem,
  FileViewerProps
} from '../../types/file-viewer'
import { UEmpty } from '../empty'
import PreviewDock from '../image-previewer/preview-dock.vue'
import { UScroll } from '../scroll'
import UFileViewerToolbar from './file-viewer-toolbar.vue'
import { FILE_VIEWER_KIND_LABEL, formatBytes, inferKind } from './helper'

// 根为 Teleport，无 fallthrough 落点，关闭 attrs 继承
defineOptions({ name: 'UFileViewer', inheritAttrs: false })

const {
  files,
  sheetMaxRows = 50_000,
  rotatable = true,
  closeOnClickBackdrop = true,
  closeOnEsc = true
} = defineProps<FileViewerProps>()

const emit = defineEmits<FileViewerEmits>()

/** 顶栏右侧自定义操作位，交给业务方注入下载 / 打印等按钮 */
defineSlots<{ actions?: (props: { file: FileViewerNormalizedItem | undefined }) => unknown }>()

const cls = bem('file-viewer')

/** 工具栏显示缩放控件的类型；缩放一律由 previewer 内部实现，宿主只透传命令并回显级别 */
const ZOOMABLE_KINDS = new Set<FileViewerKind>(['image', 'pdf', 'ofd'])

/** 键盘快捷键跳过这些元素，避免打断输入 / 视频控制条 */
const SKIP_KEY_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO'])

const activeId = defineModel<string | undefined>('modelValue', { default: undefined })
const openModel = defineModel<boolean | undefined>('open', { default: undefined })

const rootRef = useTemplateRef<HTMLDivElement>('rootRef')
const sidebarRef = useTemplateRef<HTMLElement>('sidebarRef')
const previewerRef = useTemplateRef<{
  zoomIn?: () => void
  zoomOut?: () => void
  resetZoom?: () => void
  rotateLeft?: () => void
  rotateRight?: () => void
}>('previewerRef')
/** 预览器上报的缩放级别，驱动控制台回显与禁用态 */
const previewerZoomLevel = ref(1)
/** 预览器上报的连续旋转角度（仅图片） */
const previewerRotation = ref(0)
/** 文档预览器上报的页码 */
const pageInfo = shallowRef<{ current: number; total: number } | null>(null)
/** 内嵌模式的一键全屏扩展态 */
const isFullscreen = ref(false)

const PreviewerMap: Record<FileViewerKind, ReturnType<typeof defineAsyncComponent>> = {
  image: defineAsyncComponent(() => import('./previewers/image-previewer.vue')),
  video: defineAsyncComponent(() => import('./previewers/video-previewer.vue')),
  pdf: defineAsyncComponent(() => import('./previewers/pdf-previewer.vue')),
  sheet: defineAsyncComponent(() => import('./previewers/sheet-previewer.vue')),
  docx: defineAsyncComponent(() => import('./previewers/docx-previewer.vue')),
  ofd: defineAsyncComponent(() => import('./previewers/ofd-previewer.vue')),
  text: defineAsyncComponent(() => import('./previewers/text-previewer.vue'))
}

const normalizedFiles = computed<FileViewerNormalizedItem[]>(() =>
  files.map((f, i) =>
    Object.assign({}, f, { id: f.id ?? `file-${i}`, kind: inferKind(f.name, f.kind) })
  )
)

const activeIndex = computed(() => normalizedFiles.value.findIndex((f) => f.id === activeId.value))
const activeFile = computed(() => normalizedFiles.value[activeIndex.value])
const hasPrev = computed(() => activeIndex.value > 0)
const hasNext = computed(
  () => activeIndex.value >= 0 && activeIndex.value < normalizedFiles.value.length - 1
)

/** 单文件 / 空列表直接全画布展示：侧栏不占位也不渲染 */
const hasSidebar = computed(() => normalizedFiles.value.length > 1)

/** 是否启用模态模式：只要父组件显式传入 open（含 v-model:open），即进入模态 */
const isModal = computed(() => openModel.value !== undefined)
/** 实际处于浮层形态：外部模态展开或内嵌全屏扩展 */
const isOverlay = computed(() => (isModal.value ? openModel.value === true : isFullscreen.value))

const activeIndexLabel = computed(() =>
  activeIndex.value >= 0 ? `${activeIndex.value + 1} / ${normalizedFiles.value.length}` : ''
)
const isZoomable = computed(() => !!activeFile.value && ZOOMABLE_KINDS.has(activeFile.value.kind))
const isRotatable = computed(() => rotatable && activeFile.value?.kind === 'image')
const isTransformReset = computed(
  () => Math.abs(previewerZoomLevel.value - 1) < 0.02 && previewerRotation.value % 360 === 0
)
const dockVisible = computed(
  () => isZoomable.value || (!!pageInfo.value && pageInfo.value.total > 1)
)

const media = typeof window !== 'undefined' ? window.matchMedia('(max-width: 720px)') : null
const isNarrow = ref(media?.matches ?? false)
/** 桌面默认展开，窄屏默认收起为抽屉 */
const sidebarOpen = ref(!isNarrow.value)

if (media) {
  const onMediaChange = () => {
    isNarrow.value = media.matches
    sidebarOpen.value = !media.matches
  }
  media.addEventListener('change', onMediaChange)
  onBeforeUnmount(() => media.removeEventListener('change', onMediaChange))
}

function activate(id: string) {
  if (activeId.value === id) return
  activeId.value = id
  const f = normalizedFiles.value.find((x) => x.id === id)
  if (f) emit('change', f)
}

function selectItem(id: string) {
  activate(id)
  if (isNarrow.value) sidebarOpen.value = false
}

function prev() {
  const target = normalizedFiles.value[activeIndex.value - 1]
  if (target) activate(target.id)
}

function next() {
  const target = normalizedFiles.value[activeIndex.value + 1]
  if (target) activate(target.id)
}

function zoomIn() {
  previewerRef.value?.zoomIn?.()
}

function zoomOut() {
  previewerRef.value?.zoomOut?.()
}

// 重置后的回显交给预览器同步 emit 的 zoom-change / rotate-change（image 回 100% 且旋转归零）
function resetTransform() {
  previewerRef.value?.resetZoom?.()
}

function rotateLeft() {
  previewerRef.value?.rotateLeft?.()
}

function rotateRight() {
  previewerRef.value?.rotateRight?.()
}

function toggleSidebar() {
  if (hasSidebar.value) sidebarOpen.value = !sidebarOpen.value
}

function closeSidebar() {
  sidebarOpen.value = false
}

function toggleFullscreen() {
  if (!isModal.value) isFullscreen.value = !isFullscreen.value
}

function handleChildError(err: unknown) {
  if (activeFile.value) emit('error', { file: activeFile.value, error: err })
}

function handleClose() {
  if (isModal.value) openModel.value = false
  else isFullscreen.value = false
}

function handleKeydown(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const el = e.target as HTMLElement | null
  if (el && (el.isContentEditable || SKIP_KEY_TAGS.has(el.tagName))) return

  if (e.key === 'Escape') {
    if (!isOverlay.value || (isModal.value && closeOnEsc === false)) return
    e.preventDefault()
    e.stopPropagation()
    handleClose()
    return
  }

  let action: (() => void) | undefined
  if (e.key === 'ArrowLeft' && activeFile.value?.kind !== 'sheet' && hasPrev.value) action = prev
  else if (e.key === 'ArrowRight' && activeFile.value?.kind !== 'sheet' && hasNext.value)
    action = next
  else if ((e.key === '+' || e.key === '=') && isZoomable.value) action = zoomIn
  else if (e.key === '-' && isZoomable.value) action = zoomOut
  else if (e.key === '0' && isZoomable.value) action = resetTransform
  else if (e.key === 'r' && isRotatable.value) action = rotateRight
  else if (e.key === 'R' && isRotatable.value) action = rotateLeft
  else if (e.key === '[' && hasSidebar.value) action = toggleSidebar

  if (action) {
    e.preventDefault()
    action()
  }
}

// 浮层态由 window capture 统一接管，内嵌态只在根容器聚焦时响应，避免同一事件双触发
function handleRootKeydown(e: KeyboardEvent) {
  if (!isOverlay.value) handleKeydown(e)
}

function handleWindowKeydown(e: KeyboardEvent) {
  if (isOverlay.value) handleKeydown(e)
}

function handleBackdropMousedown() {
  if (isOverlay.value && closeOnClickBackdrop !== false) handleClose()
}

watch(
  normalizedFiles,
  (list) => {
    if (!list.length) {
      activeId.value = undefined
      return
    }
    if (!list.some((f) => f.id === activeId.value)) activeId.value = list[0]!.id
  },
  { immediate: true }
)

// 切文件时 out-in 模式下新预览器全新挂载并自行回初始级别，这里同步回显并清空页码
watch(
  () => activeFile.value?.id,
  async () => {
    previewerZoomLevel.value = 1
    previewerRotation.value = 0
    pageInfo.value = null
    if (!hasSidebar.value || !sidebarOpen.value) return
    await nextTick()
    sidebarRef.value?.querySelector('.is-active')?.scrollIntoView?.({ block: 'nearest' })
  }
)

let previousBodyOverflow = ''
let isBodyLocked = false

function setBodyLocked(locked: boolean) {
  if (locked === isBodyLocked || typeof document === 'undefined') return
  if (locked) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = previousBodyOverflow
  }
  isBodyLocked = locked
}

watch(
  isOverlay,
  (overlay, _, onCleanup) => {
    // 依赖重跑前与作用域销毁时统一解锁 + 摘除 keydown 监听
    onCleanup(() => {
      setBodyLocked(false)
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleWindowKeydown, true)
      }
    })
    setBodyLocked(overlay)
    if (!overlay) return
    nextTick(() => rootRef.value?.focus())
    if (typeof window !== 'undefined') window.addEventListener('keydown', handleWindowKeydown, true)
  },
  { immediate: true }
)

defineExpose<_FileViewerExposed>({ activeId, activate, next, prev })
</script>
