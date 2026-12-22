<template>
  <aside :class="[cls.b, bem.is('fullscreen', fullscreen)]">
    <div :class="cls.e('card')">
      <div :class="cls.e('header')">
        <UIcon v-if="headerIcon" :class="[cls.e('icon'), statusClass]">
          <component :is="headerIcon" />
        </UIcon>
        <span :class="cls.e('title')">{{ panelTitle }}</span>
        <slot name="header-actions" :fullscreen="fullscreen" :refresh="refresh" />
        <button
          v-if="refreshable"
          type="button"
          :class="cls.e('refresh')"
          title="刷新"
          aria-label="刷新"
          @click="refresh"
        >
          <UIcon><Refresh /></UIcon>
        </button>
        <button
          v-if="fullscreenable"
          type="button"
          :class="cls.e('fullscreen')"
          :title="fullscreen ? '还原' : '全屏'"
          :aria-label="fullscreen ? '还原' : '全屏'"
          @click="fullscreen = !fullscreen"
        >
          <UIcon>
            <Recover v-if="fullscreen" />
            <Maximum v-else />
          </UIcon>
        </button>
        <button
          v-if="closable"
          type="button"
          :class="cls.e('close')"
          title="关闭面板"
          aria-label="关闭面板"
          @click="emit('close')"
        >
          <UIcon><Close /></UIcon>
        </button>
      </div>

      <UScroll :class="cls.e('body')">
        <!-- 以 keyed Fragment 触发内容刷新：无论默认插槽或工具 render 都会重建实例 -->
        <template v-for="k in [refreshKey]" :key="`refresh-${k}`">
          <slot
            :tool-call="toolCall"
            :args="parsedArgs"
            :result="parsedResult"
            :refresh-key="refreshKey"
          >
            <component
              :is="resolvedTool.render"
              v-if="resolvedTool?.render && toolCall"
              :tool-call="toolCall"
              :args="parsedArgs"
              :result="parsedResult"
            />
            <div v-else-if="toolCall" :class="cls.e('fallback')">
              <pre
                v-if="fallbackRaw"
                :class="[cls.e('data'), bem.is('error', toolCall.status === 'error')]"
                >{{ fallbackRaw }}</pre>
            </div>
          </slot>
        </template>
      </UScroll>
    </div>
  </aside>
</template>

<script lang="ts" setup>
import './style'
import { UIcon, UScroll } from '@veltra/desktop'
import { Close, Maximum, Recover, Refresh } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, onWatcherCleanup, ref, watch } from 'vue'

import type { ChatToolCall } from '../../chat/types'
import type { _AiSidePanelExposed, AiSidePanelProps } from '../../types'
import { useToolCallBrief } from '../_shared/tool-call-brief'
import { formatToolData } from '../_shared/tool-format'

defineOptions({ name: 'UAiSidePanel' })

const {
  toolCall,
  tool: toolProp,
  toolIcons,
  toolIconMatcher,
  title,
  icon,
  refreshable = true,
  fullscreenable = true,
  closable = true
} = defineProps<Omit<AiSidePanelProps, 'fullscreen'>>()

const fullscreen = defineModel<boolean>('fullscreen', { default: false })

const emit = defineEmits<{
  /** 点击刷新按钮时触发 */
  (e: 'refresh'): void
  /** 点击关闭按钮时触发 */
  (e: 'close'): void
}>()

defineSlots<{
  /** 自定义面板主体内容 */
  default(scope: {
    toolCall?: ChatToolCall
    args: Record<string, unknown> | undefined
    result: unknown
    refreshKey: number
  }): unknown
  /** 头部自定义操作区（位于刷新按钮之前） */
  'header-actions'(scope: { fullscreen: boolean; refresh: () => void }): unknown
}>()

const cls = bem('ai-side-panel')

// 切换聚焦的工具调用时仅在全屏态才退出全屏，避免冗余 emit
watch(
  () => toolCall?.id,
  () => {
    if (fullscreen.value) fullscreen.value = false
  }
)

// 全屏态支持按 Escape 退出全屏
watch(
  fullscreen,
  (isFull) => {
    if (!isFull || typeof window === 'undefined') return
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        fullscreen.value = false
      }
    }
    window.addEventListener('keydown', onKeydown)
    onWatcherCleanup(() => window.removeEventListener('keydown', onKeydown))
  },
  { immediate: true }
)

/** 刷新计数：递增时强制重建面板内渲染实例 */
const refreshKey = ref(0)

const refresh = () => {
  refreshKey.value += 1
  emit('refresh')
}

const {
  tool: resolvedTool,
  statusClass,
  headerIcon: briefIcon,
  parsedArgs,
  parsedResult
} = useToolCallBrief(() => toolCall, {
  tool: () => toolProp,
  toolIcons: () => toolIcons,
  toolIconMatcher: () => toolIconMatcher
})

/** 头部图标：显式 icon > 工具图标（无 toolCall 时不显示默认兜底图标） */
const headerIcon = computed(() => icon ?? (toolCall ? briefIcon.value : undefined))

/** 面板标题：显式 title > panelTitle > label > name */
const panelTitle = computed(() => {
  if (title !== undefined) return title
  const t = resolvedTool.value
  const pt = t?.panelTitle
  if (typeof pt === 'function' && toolCall) return pt(parsedArgs.value, toolCall)
  return (typeof pt === 'string' ? pt : undefined) ?? t?.label ?? toolCall?.name ?? ''
})

/** 未提供 render 时的兜底展示：包含 error / result / view 并美化格式化 */
const fallbackRaw = computed(() => {
  if (!toolCall) return undefined
  const raw = toolCall.error ?? toolCall.result ?? toolCall.view
  if (raw == null) return undefined
  const formatted = formatToolData(raw)
  return formatted.trim() ? formatted : undefined
})

defineExpose<_AiSidePanelExposed>({ fullscreen, refresh })
</script>
