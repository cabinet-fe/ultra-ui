<template>
  <UDropdown
    v-if="usage"
    :class="cls.b"
    trigger="click"
    :direction
    :alignment
    width="auto"
    min-width="260px"
    :content-class="cls.e('panel')"
  >
    <template #trigger>
      <button type="button" :class="cls.e('trigger')" :aria-label="locale.usageTitle">
        <svg :class="cls.e('ring')" viewBox="0 0 36 36" aria-hidden="true">
          <circle :class="cls.e('ring-track')" cx="18" cy="18" r="14" />
          <circle
            :class="[
              cls.e('ring-value'),
              bem.is('warning', usageLevel === 'warning'),
              bem.is('danger', usageLevel === 'danger')
            ]"
            cx="18"
            cy="18"
            r="14"
            pathLength="100"
            transform="rotate(-90 18 18)"
            :stroke-dasharray="`${ringPercent} 100`"
            :stroke-linecap="ringPercent > 0 ? 'round' : undefined"
          />
        </svg>
      </button>
    </template>

    <template #content>
      <slot
        :usage="usage"
        :last-request-usage="lastRequestUsage"
        :context-window="contextWindow"
        :context-percent="contextPercent"
        :context-text="contextText"
        :cache-hit-rate="cacheHitRate"
        :rows="usageRows"
      >
        <div :class="cls.e('body')">
          <template v-if="contextWindow && lastRequestUsage">
            <div :class="cls.e('header')">{{ locale.usageContextWindow }}</div>
            <div :class="cls.e('summary')">
              <span
                :class="[
                  cls.e('percent'),
                  bem.is('warning', usageLevel === 'warning'),
                  bem.is('danger', usageLevel === 'danger')
                ]"
              >
                {{ formatPercent(contextPercent ?? 0) }} {{ locale.usageUsed }}
              </span>
              <span :class="cls.e('window-text')">{{ contextText }}</span>
            </div>

            <div :class="cls.e('bar')" role="presentation">
              <span
                v-if="promptBarWidth > 0"
                :class="[cls.e('bar-segment'), cls.m('prompt')]"
                :style="{ width: `${promptBarWidth}%` }"
              />
              <span
                v-if="completionBarWidth > 0"
                :class="[cls.e('bar-segment'), cls.m('completion')]"
                :style="{ width: `${completionBarWidth}%` }"
              />
            </div>

            <div :class="cls.e('legend')">
              <div :class="cls.e('row')">
                <span :class="cls.e('label')">
                  <span :class="[cls.e('dot'), cls.m('prompt')]" />
                  {{ locale.usagePrompt }}
                </span>
                <span :class="cls.e('value')">{{
                  formatTokenCount(lastRequestUsage.promptTokens)
                }}</span>
              </div>
              <div :class="cls.e('row')">
                <span :class="cls.e('label')">
                  <span :class="[cls.e('dot'), cls.m('completion')]" />
                  {{ locale.usageCompletion }}
                </span>
                <span :class="cls.e('value')">{{
                  formatTokenCount(lastRequestUsage.completionTokens)
                }}</span>
              </div>
              <div :class="cls.e('row')">
                <span :class="cls.e('label')">
                  <span :class="[cls.e('dot'), cls.m('free')]" />
                  {{ locale.usageFree }}
                </span>
                <span :class="cls.e('value')">{{ formatTokenCount(freeTokens) }}</span>
              </div>
            </div>

            <div :class="cls.e('divider')" />
          </template>

          <div :class="cls.e('list')">
            <div v-for="row in usageRows" :key="row.label" :class="cls.e('row')">
              <span :class="cls.e('label')">{{ row.label }}</span>
              <span :class="[cls.e('value'), row.accent && bem.is('accent')]">{{ row.value }}</span>
            </div>
          </div>
        </div>
      </slot>
    </template>
  </UDropdown>
</template>

<script lang="ts" setup>
import './style'
import { n } from '@cat-kit/core'
import { UDropdown } from '@veltra/desktop'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { ChatTokenUsage } from '../../chat/types'
import type { AiContextUsageProps } from '../../types'
import { useAiLocale } from '../_shared/di'

defineOptions({ name: 'UAiContextUsage' })

const {
  usage,
  lastRequestUsage,
  contextWindow,
  detail = false,
  direction = 'top',
  alignment = 'end'
} = defineProps<AiContextUsageProps>()

defineSlots<{
  default?: (scope: {
    usage: ChatTokenUsage
    lastRequestUsage?: ChatTokenUsage | null
    contextWindow?: number
    contextPercent: number | null
    contextText: string
    cacheHitRate: number | null
    rows: { label: string; value: string; accent?: boolean }[]
  }) => unknown
}>()

const cls = bem('ai-context-usage')
const locale = useAiLocale()

/**
 * 用量数字：不到 1000 原样；≥1000 用 K；≥100 万用 M。
 * 最多 1 位小数，整数不写 `.0`（1000 → 1K，1500 → 1.5K）。
 */
const formatTokenCount = (count: number) => {
  const scaled = (value: number, unit: 'K' | 'M') => `${n(value).fixed({ maxPrecision: 1 })}${unit}`
  if (count < 1000) return String(count)
  if (count < 1_000_000) {
    const thousands = n(count / 1000).fixed({ maxPrecision: 1 })
    // 四舍五入后会变成 1000K 时改用 M
    return Number(thousands) >= 1000 ? scaled(count / 1_000_000, 'M') : `${thousands}K`
  }
  return scaled(count / 1_000_000, 'M')
}

/** 百分比：最多 1 位小数，整数不写 `.0` */
const formatPercent = (p: number) => {
  const rounded = Math.round(p * 10) / 10
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)}%`
}

/** 上下文真实占比（%），超窗时不钳位，缺数据时为 null */
const contextPercent = computed(() => {
  const win = contextWindow
  const total = lastRequestUsage?.totalTokens
  if (!win || total == null) return null
  return (total / win) * 100
})

/** SVG 圆环填充上限钳位 100% */
const ringPercent = computed(() => {
  const percent = contextPercent.value
  if (percent == null) return 0
  return Math.min(100, Math.max(0, percent))
})

/** 占用率分级状态（>= 95% danger，>= 80% warning） */
const usageLevel = computed<'danger' | 'warning' | null>(() => {
  const percent = contextPercent.value
  if (percent == null) return null
  if (percent >= 95) return 'danger'
  if (percent >= 80) return 'warning'
  return null
})

/** 进度条输入段占比（%） */
const promptBarWidth = computed(() => {
  if (!contextWindow || !lastRequestUsage) return 0
  return Math.min(100, Math.max(0, (lastRequestUsage.promptTokens / contextWindow) * 100))
})

/** 进度条输出段占比（%），与输入段合计不超过 100% */
const completionBarWidth = computed(() => {
  if (!contextWindow || !lastRequestUsage) return 0
  const remaining = Math.max(0, 100 - promptBarWidth.value)
  return Math.min(remaining, Math.max(0, (lastRequestUsage.completionTokens / contextWindow) * 100))
})

/** 剩余可用 token */
const freeTokens = computed(() => {
  if (!contextWindow || !lastRequestUsage) return 0
  return Math.max(0, contextWindow - lastRequestUsage.totalTokens)
})

/** 缓存命中率（%）：基于会话累计 cacheHitTokens / promptTokens */
const cacheHitRate = computed(() => {
  if (!usage || usage.cacheHitTokens == null || usage.promptTokens <= 0) return null
  return Math.min(100, Math.max(0, (usage.cacheHitTokens / usage.promptTokens) * 100))
})

/** 面板右上角容量文案：135K / 512K tokens */
const contextText = computed(() => {
  const win = contextWindow
  const total = lastRequestUsage?.totalTokens
  if (!win || total == null) return ''
  return `${formatTokenCount(total)} / ${formatTokenCount(win)} tokens`
})

/** 明细面板行：总计 / 输入 / 输出；明细开关下再拼缓存命中率与缓存项，缺字段不写 0 */
const usageRows = computed(() => {
  if (!usage) return []
  const loc = locale.value
  const rows: { label: string; value: string; accent?: boolean }[] = [
    { label: loc.usageTotal, value: formatTokenCount(usage.totalTokens) },
    { label: loc.usagePrompt, value: formatTokenCount(usage.promptTokens) },
    { label: loc.usageCompletion, value: formatTokenCount(usage.completionTokens) }
  ]
  if (detail) {
    if (cacheHitRate.value != null) {
      rows.push({
        label: loc.usageCacheHitRate,
        value: formatPercent(cacheHitRate.value),
        accent: true
      })
    }
    if (usage.cacheHitTokens != null) {
      rows.push({ label: loc.usageCacheHit, value: formatTokenCount(usage.cacheHitTokens) })
    }
    if (usage.cacheMissTokens != null) {
      rows.push({ label: loc.usageCacheMiss, value: formatTokenCount(usage.cacheMissTokens) })
    }
    if (usage.cacheCreationTokens != null) {
      rows.push({
        label: loc.usageCacheCreation,
        value: formatTokenCount(usage.cacheCreationTokens)
      })
    }
  }
  return rows
})
</script>
