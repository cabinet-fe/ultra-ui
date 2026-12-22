<template>
  <div class="stats-report">
    <div v-if="toolCall.status === 'error'" class="stats-report__tip">
      统计报告生成失败：{{ toolCall.error }}
    </div>
    <div v-else-if="!input" class="stats-report__tip">正在生成统计报告…</div>
    <template v-else>
      <div class="stats-report__scroll">
        <!-- 导出目标：内容区（摘要 + 图表）外加内边距与底色，不含底部导出入口 -->
        <div ref="captureRef" class="stats-report__capture">
          <p class="stats-report__summary">{{ input.summary }}</p>
          <div v-for="(chart, index) in input.charts" :key="index" class="stats-report__chart">
            <div v-if="chart.title" class="stats-report__chart-title">{{ chart.title }}</div>
            <div class="stats-report__chart-body">
              <canvas :ref="(el) => setCanvas(index, el)"></canvas>
            </div>
          </div>
        </div>
      </div>
      <div class="stats-report__actions">
        <button type="button" class="stats-report__export" :disabled="exporting" @click="exportPng">
          导出 PNG
        </button>
        <button type="button" class="stats-report__export" :disabled="exporting" @click="exportPdf">
          导出 PDF
        </button>
        <span v-if="exportError" class="stats-report__error">{{ exportError }}</span>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import type { ChatToolRenderProps } from '@veltra/ai'
import { currentTheme } from '@veltra/styles/theme'
import Chart from 'chart.js/auto'
import type { ChartConfiguration } from 'chart.js/auto'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { ChartSpec, RenderStatsInput } from './render-stats-input'
import { resolveChartTheme, withAlpha, type ChartTheme } from './stats-chart-theme'
import { exportStatsPdf } from './stats-pdf-export'

defineOptions({ name: 'StatsReport' })

const { toolCall, args } = defineProps<ChatToolRenderProps<RenderStatsInput>>()

/** 渲染载荷直接来自框架预解析的强类型 args；流式参数未闭合时为 undefined */
const input = computed<RenderStatsInput | null>(() =>
  args && Array.isArray(args.charts) ? args : null
)

/** 图表画布：v-for 函数 ref 按 index 收集（更新时重灌、卸载时销毁 Chart 实例） */
const canvases: (HTMLCanvasElement | null)[] = []

function setCanvas(index: number, el: unknown) {
  canvases[index] = (el as HTMLCanvasElement | null) ?? null
}

const charts: Chart[] = []

/** 单图配置：pie 取首个系列；bar / line 多系列，第二系列起挂右侧副轴（沿用 stats 卡片口径） */
function buildChartConfig(chart: ChartSpec, theme: ChartTheme): ChartConfiguration {
  const { labels, series } = chart.data
  const font = (size: number) => ({ family: theme.fontFamily, size })
  const legendLabels = {
    color: theme.text.main,
    usePointStyle: true,
    boxWidth: 8,
    boxHeight: 8,
    padding: 14,
    font: font(12)
  }
  const tooltip = {
    backgroundColor: theme.surface,
    titleColor: theme.text.title,
    bodyColor: theme.text.main,
    borderColor: theme.border,
    borderWidth: 1,
    cornerRadius: Math.min(theme.radius, 8),
    padding: 10,
    boxPadding: 4,
    usePointStyle: true,
    titleFont: { ...font(12), weight: '600' as const },
    bodyFont: font(12)
  }

  if (chart.type === 'pie') {
    const first = series[0]
    const colors = labels.map((_, index) => theme.palette[index % theme.palette.length]!)
    return {
      type: 'pie',
      data: {
        labels,
        datasets: first
          ? [
              {
                label: first.name,
                data: first.values,
                backgroundColor: colors,
                borderColor: theme.surface,
                borderWidth: 2,
                hoverBackgroundColor: colors,
                hoverBorderColor: theme.surface,
                hoverBorderWidth: 2,
                hoverOffset: 6
              }
            ]
          : []
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: 4 },
        plugins: { legend: { display: true, position: 'bottom', labels: legendLabels }, tooltip }
      }
    }
  }

  const secondary = series.length > 1
  const tick = { color: theme.text.second, padding: 8, font: font(11) }
  return {
    type: chart.type,
    data: {
      labels,
      datasets: series.map((item, index) => {
        const color = theme.palette[index % theme.palette.length]!
        const yAxisID = secondary && index > 0 ? 'y1' : 'y'
        if (chart.type === 'bar') {
          return {
            label: item.name,
            data: item.values,
            yAxisID,
            backgroundColor: withAlpha(color, 0.82),
            hoverBackgroundColor: color,
            borderColor: color,
            borderWidth: 0,
            borderRadius: Math.min(theme.radius, 6),
            borderSkipped: 'bottom' as const,
            maxBarThickness: 44,
            categoryPercentage: 0.72,
            barPercentage: 0.86,
            pointStyle: 'rectRounded' as const
          }
        }
        return {
          label: item.name,
          data: item.values,
          yAxisID,
          borderColor: color,
          backgroundColor: withAlpha(color, 0.12),
          fill: !secondary,
          borderWidth: 2.5,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: color,
          pointBorderColor: theme.surface,
          pointBorderWidth: 2,
          pointHoverBorderColor: theme.surface,
          pointHoverBorderWidth: 2,
          pointStyle: 'circle' as const
        }
      })
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 4, right: 6, bottom: 0, left: 0 } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: secondary, position: 'top', align: 'end', labels: legendLabels },
        tooltip
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { ...tick, maxRotation: 0, autoSkipPadding: 12 }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: (context) => (context.tick.value === 0 ? theme.zeroLine : theme.grid),
            drawTicks: false
          },
          border: { display: false, dash: [4, 4] },
          ticks: { ...tick, maxTicksLimit: 6 }
        },
        ...(secondary
          ? {
              y1: {
                position: 'right' as const,
                beginAtZero: true,
                grid: { display: false },
                border: { display: false },
                ticks: { ...tick, maxTicksLimit: 6 }
              }
            }
          : {})
      }
    }
  }
}

function destroyCharts() {
  for (const chart of charts) chart.destroy()
  charts.length = 0
}

function renderCharts() {
  destroyCharts()
  const specs = input.value?.charts ?? []
  canvases.length = specs.length
  for (const [index, spec] of specs.entries()) {
    const canvas = canvases[index]
    if (!canvas) continue
    const theme = resolveChartTheme(getComputedStyle(canvas))
    charts.push(new Chart(canvas, buildChartConfig(spec, theme)))
  }
}

// 面板头部刷新按钮经 refreshKey 重挂载本组件，onMounted 重建图表；
// 面板切换聚焦到另一次调用时 args 变化，主题切换时 currentTheme 变化，均重灌图表
onMounted(renderCharts)
watch([() => args, currentTheme], () => nextTick(renderCharts))
onBeforeUnmount(destroyCharts)

/** 导出目标（带内边距与底色的内容区 ref）；导出中禁用入口防重复触发，失败就地提示不静默 */
const captureRef = ref<HTMLElement | null>(null)
const exporting = ref(false)
const exportError = ref('')

/** 导出采样倍数：3 倍下贴到 A4 内容宽约 300 DPI */
const EXPORT_PIXEL_RATIO = 3

/** 等两个 rAF：Chart 重绘经 animator 在 rAF 调度，确保截图拿到新位图 */
function nextFrame(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  )
}

/**
 * 以导出采样倍数重灌图表位图并执行截图，导出完还原设备 DPR。
 * devicePixelRatio 必须写入 chart.config.options（原始配置）再 update+resize
 * 重建 backing store——直接写 chart.options 会被 resolved 代理在 update 时丢弃。
 */
async function captureWithChartDensity(capture: () => Promise<string>): Promise<string> {
  for (const chart of charts) {
    if (chart.config.options) chart.config.options.devicePixelRatio = EXPORT_PIXEL_RATIO
  }
  try {
    for (const chart of charts) chart.update()
    for (const chart of charts) chart.resize()
    await nextFrame()
    return await capture()
  } finally {
    for (const chart of charts) {
      if (chart.config.options) chart.config.options.devicePixelRatio = window.devicePixelRatio
    }
    for (const chart of charts) chart.update()
    for (const chart of charts) chart.resize()
  }
}

/** 生成报告快照 PNG dataURL；html-to-image 仅在导出点击时动态 import（不进首屏 chunk） */
async function captureReport(): Promise<string> {
  const { toPng } = await import('html-to-image')
  const capture = captureRef.value
  if (!capture) throw new Error('报告内容尚未渲染')
  // 内容区自身带面板卡片同款底色（CSS），导出随浅 / 暗色主题
  return captureWithChartDensity(() => toPng(capture, { pixelRatio: EXPORT_PIXEL_RATIO }))
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  link.click()
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = filename
  link.href = url
  link.click()
  // 延迟回收：click 触发的下载需先拿到 blob 引用，立即 revoke 在部分浏览器会截断下载
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function exportPng() {
  exporting.value = true
  exportError.value = ''
  try {
    downloadDataUrl(await captureReport(), '统计报告.png')
  } catch (error) {
    exportError.value = `导出 PNG 失败：${errorMessage(error)}`
  } finally {
    exporting.value = false
  }
}

/** PDF 导出：pdf-lib 原生文字 + 图表 JPEG 位图混排（A4 版式 / 页边距 / 分页见 stats-pdf-layout 与 stats-pdf-export） */
async function exportPdf() {
  exporting.value = true
  exportError.value = ''
  try {
    const capture = captureRef.value
    const payload = input.value
    if (!capture || !payload) throw new Error('报告内容尚未渲染')
    // 底色 / 文字色取内容区 computed style（面板 token），导出随浅 / 暗色主题
    const style = getComputedStyle(capture)
    const blob = await exportStatsPdf({
      input: payload,
      charts,
      canvases,
      backgroundColor: style.backgroundColor,
      textColor: style.color
    })
    downloadBlob(blob, '统计报告.pdf')
  } catch (error) {
    exportError.value = `导出 PDF 失败：${errorMessage(error)}`
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="scss">
// 面板体是 UScroll 的内容层（高度 auto），height: 100% 不生效；
// 绝对定位挂到 UScroll 根（position: relative）铺满面板体，面板拖宽 / 全屏均自适应
.stats-report {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
}

.stats-report__scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.stats-report__capture {
  padding: 16px;
  // 导出底色：面板卡片同款 token，导出随浅 / 暗色主题与面板观感一致
  background: var(--u-bg-color-top);
}

.stats-report__summary {
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 1.6;
}

.stats-report__chart {
  margin-top: 12px;
}

.stats-report__chart-title {
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 500;
}

.stats-report__chart-body {
  height: 240px;
}

.stats-report__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding: 10px 16px 12px;
}

.stats-report__export {
  padding: 3px 12px;
  border: 1px solid var(--u-border-color);
  border-radius: var(--u-radius-default);
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  line-height: 20px;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: var(--u-color-primary);
    border-color: var(--u-color-primary);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.stats-report__error {
  color: var(--u-color-danger);
  font-size: 12px;
}

.stats-report__tip {
  padding: 24px;
  color: var(--u-text-color-second);
  font-size: 13px;
  text-align: center;
}
</style>
