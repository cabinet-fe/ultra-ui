<template>
  <header :class="cls.e('head')">
    <div :class="cls.e('head-main')">
      <button
        v-if="sidebarToggle"
        :class="[cls.e('icon'), bem.is('active', sidebarOpen)]"
        type="button"
        aria-label="切换文件列表"
        title="文件列表 ([)"
        @click="emit('toggle-sidebar')"
      >
        <u-icon :size="15">
          <List />
        </u-icon>
      </button>
      <span v-if="file" :class="[cls.e('badge'), cls.em('badge', file.kind)]">
        {{ label(file.kind) }}
      </span>
      <span :class="cls.e('name')" :title="file?.name">{{ file?.name ?? '—' }}</span>
      <span v-if="file?.size != null" :class="cls.e('size')">{{ formatBytes(file.size) }}</span>
    </div>
    <div :class="cls.e('head-actions')">
      <span v-if="multi" :class="cls.e('nav')">
        <button
          :class="cls.e('icon')"
          :disabled="!hasPrev"
          type="button"
          aria-label="上一个"
          title="上一个"
          @click="emit('prev')"
        >
          <u-icon :size="13">
            <ArrowLeft />
          </u-icon>
        </button>
        <span :class="cls.e('nav-index')">{{ indexLabel }}</span>
        <button
          :class="cls.e('icon')"
          :disabled="!hasNext"
          type="button"
          aria-label="下一个"
          title="下一个"
          @click="emit('next')"
        >
          <u-icon :size="13">
            <ArrowRight />
          </u-icon>
        </button>
      </span>
      <slot name="actions" :file="file" />
      <button
        v-if="!modal && !fullscreen"
        :class="cls.e('icon')"
        type="button"
        aria-label="全屏查看"
        title="全屏查看"
        @click="emit('toggle-fullscreen')"
      >
        <u-icon :size="15">
          <Maximum />
        </u-icon>
      </button>
      <button
        v-if="modal || fullscreen"
        :class="cls.e('icon')"
        type="button"
        aria-label="关闭预览"
        title="关闭"
        @click="emit('close')"
      >
        <u-icon :size="16">
          <Close />
        </u-icon>
      </button>
    </div>
  </header>
</template>

<script lang="ts" setup>
import './style'
import { ArrowLeft, ArrowRight, Close, List, Maximum } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

import type { FileViewerKind, FileViewerNormalizedItem } from '../../types/file-viewer'
import { UIcon } from '../icon'
import { FILE_VIEWER_KIND_LABEL, formatBytes } from './helper'

defineOptions({ name: 'UFileViewerToolbar' })

defineProps<{
  /** 当前激活文件；无激活文件时标题区显示占位 */
  file?: FileViewerNormalizedItem
  /** 「当前 / 总数」回显文案 */
  indexLabel: string
  /** 多文件时显示紧凑切换器 */
  multi: boolean
  hasPrev: boolean
  hasNext: boolean
  /** 显示侧栏折叠按钮 */
  sidebarToggle: boolean
  sidebarOpen: boolean
  /** 外部模态模式：隐藏内嵌全屏按钮 */
  modal: boolean
  /** 内嵌全屏展开态 */
  fullscreen: boolean
}>()

const emit = defineEmits<{
  (e: 'prev'): void
  (e: 'next'): void
  (e: 'toggle-sidebar'): void
  (e: 'toggle-fullscreen'): void
  (e: 'close'): void
}>()

/** 顶栏右侧自定义操作位（下载 / 打印等由业务方按需注入） */
defineSlots<{ actions?: (props: { file: FileViewerNormalizedItem | undefined }) => unknown }>()

const cls = bem('file-viewer')

function label(kind: FileViewerKind): string {
  return FILE_VIEWER_KIND_LABEL[kind]
}
</script>
