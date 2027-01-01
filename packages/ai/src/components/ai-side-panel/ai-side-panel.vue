<template>
  <aside :class="[cls.b, bem.is('fullscreen', fullscreen)]">
    <div :class="cls.e('card')">
      <div :class="[cls.e('header'), bem.is('tabbed', hasTabs)]">
        <div v-if="hasTabs" :class="cls.e('tabs')">
          <UTabsHorizontal
            v-model="resolvedActiveTab"
            :items="tabItems"
            size="small"
            :closable="tabsClosable"
            @close="handleTabClose"
          >
            <template #default="{ item }">
              <span :class="cls.e('tab')" :title="item.name ?? item.key">
                <UIcon
                  v-if="tabMetaMap.get(item.key)?.icon"
                  :class="[cls.e('tab-icon'), tabStatusClass(tabMetaMap.get(item.key)?.status)]"
                >
                  <component :is="tabMetaMap.get(item.key)!.icon" />
                </UIcon>
                <span :class="cls.e('tab-label')">{{ item.name ?? item.key }}</span>
              </span>
            </template>
          </UTabsHorizontal>
        </div>
        <template v-else>
          <UIcon v-if="headerIcon" :class="[cls.e('icon'), statusClass]">
            <component :is="headerIcon" />
          </UIcon>
          <span :class="cls.e('title')">{{ panelTitle }}</span>
        </template>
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
            :active-tab="resolvedActiveTab"
            :refresh-key="refreshKey"
          >
            <component
              :is="resolvedTool.render"
              v-if="resolvedTool?.render && toolCall"
              :key="toolCall.id"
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
import { UIcon, UScroll, UTabsHorizontal, type TabItem } from '@veltra/desktop'
import { Close, Maximum, Recover, Refresh } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, onWatcherCleanup, ref, watch } from 'vue'

import type { ChatToolCall, ChatToolCallStatus } from '../../chat/types'
import type { _AiSidePanelExposed, AiSidePanelProps, AiSidePanelTab } from '../../types'
import {
  resolveToolPanelTitle,
  toolStatusClass,
  useToolCallBrief
} from '../_shared/tool-call-brief'
import { formatToolData } from '../_shared/tool-format'

defineOptions({ name: 'UAiSidePanel' })

const {
  toolCall,
  tool: toolProp,
  toolIcons,
  toolIconMatcher,
  title,
  icon,
  tabs,
  tabsClosable = true,
  refreshable = true,
  fullscreenable = true,
  closable = true
} = defineProps<Omit<AiSidePanelProps, 'fullscreen' | 'activeTab'>>()

const fullscreen = defineModel<boolean>('fullscreen', { default: false })
const activeTab = defineModel<string | undefined>('activeTab')

const emit = defineEmits<{
  /** 点击关闭单个标签页时触发 */
  (e: 'close-tab', key: string): void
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
    activeTab: string | undefined
    refreshKey: number
  }): unknown
  /** 头部自定义操作区（位于刷新按钮之前） */
  'header-actions'(scope: { fullscreen: boolean; refresh: () => void }): unknown
}>()

const cls = bem('ai-side-panel')

const hasTabs = computed(() => Boolean(tabs?.length))

const tabItems = computed<TabItem[]>(() =>
  (tabs ?? []).map((tab) => {
    const item: TabItem = { key: tab.key, name: tab.label }
    if (tab.closable !== undefined) item.closable = tab.closable
    return item
  })
)

const tabMetaMap = computed(() => {
  const map = new Map<string, AiSidePanelTab>()
  if (tabs) {
    for (const tab of tabs) map.set(tab.key, tab)
  }
  return map
})

const resolvedActiveTab = computed<string | undefined>({
  get: () => activeTab.value ?? toolCall?.id ?? tabs?.[0]?.key,
  set: (key) => {
    if (key !== undefined) activeTab.value = key
  }
})

const tabStatusClass = (status: ChatToolCallStatus | undefined) =>
  status ? toolStatusClass(status) : ''

const handleTabClose = (item: TabItem) => {
  emit('close-tab', item.key)
}

// 无标签栏模式切换聚焦的工具调用时退出全屏；有标签栏时允许全屏下直接切换标签
watch(
  () => toolCall?.id,
  () => {
    if (!hasTabs.value && fullscreen.value) fullscreen.value = false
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
  return resolveToolPanelTitle(toolCall, resolvedTool.value, parsedArgs.value, parsedResult.value)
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
