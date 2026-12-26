<template>
  <div class="ai-chat-page">
    <div class="ai-chat-page__toolbar">
      <u-segment v-model="mode" :items="modeItems" size="small" />
      <span class="ai-chat-page__hint">{{ modeHint }}</span>
      <div v-if="mode === 'client' && uploadedFiles.length" class="ai-chat-page__file-bar">
        <u-tag
          v-for="file in uploadedFiles"
          :key="file.fileId"
          size="small"
          closable
          @close="handleRemoveUploadedFile(file.fileId)"
        >
          {{ formatUploadedTag(file) }}
        </u-tag>
      </div>
    </div>
    <div class="ai-chat-page__chat">
      <composed-demo v-if="mode === 'composed'" />
      <u-ai-chat
        v-else
        :key="mode"
        v-model:model="model"
        v-model:reasoning-level="reasoningLevel"
        :transport="activeTransport"
        :tools="activeTools"
        :system-prompt="activeSystemPrompt"
        :resolve-attachment="activeResolveAttachment"
        token-usage-detail
        :welcome="activeWelcome"
        :welcome-title="activeWelcomeTitle"
        :get-suggestions="getFollowUpSuggestions"
        @attachment-error="handleAttachmentError"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import {
  UAiChat,
  createOpenAITransport,
  createServerTransport,
  defineTool,
  getMessageText,
  type ChatAttachment,
  type ChatMessage,
  type ChatTool
} from '@veltra/ai'
import { message, USegment, UTag } from '@veltra/desktop'
import { Delete, Monitor, Sun } from '@veltra/icons/normal'
import { computed, ref } from 'vue'

import AdminPanel from './admin-panel.vue'
import ComposedDemo from './composed-demo.vue'
import { dbTools } from './db-modeling/tools'
import { loadedExcelFiles, parseAndRegisterExcelFile, removeExcelFile } from './excel/store'
import { excelTools } from './excel/tools'
import { createFakeSessionAdapter, SESSION_WELCOME } from './fake-session'
import {
  formatFileSize,
  registerUploadedFile,
  removeUploadedFile,
  uploadedFiles,
  type UploadedFileSummary
} from './file-preview/store'
import { filePreviewTools } from './file-preview/tools'
import WeatherCard from './weather-card.vue'

type ChatMode = 'client' | 'session' | 'composed'

const mode = ref<ChatMode>('client')
const modeItems = [
  { label: '客户端驱动', value: 'client' },
  { label: '服务端驱动', value: 'session' },
  { label: '原子组件组合', value: 'composed' }
]
const modeHint = computed(() => {
  if (mode.value === 'client') {
    return 'createOpenAITransport + /ai（DeepSeek 代理，auto 默认优先 /responses，失败回退 /chat/completions）'
  }
  if (mode.value === 'session') {
    return 'createServerTransport + 页内 fake adapter（不请求 DSH / session HTTP）'
  }
  return '脱离 UAiChat，使用独立组件自由编排（自定义上下文/用量环/模型推理/侧边面板，无清除会话按钮）'
})

function formatUploadedTag(file: UploadedFileSummary): string {
  const excel = loadedExcelFiles.value.find((item) => item.fileId === file.fileId)
  if (excel) {
    const rows = excel.sheets.reduce((sum, s) => sum + s.rowCount, 0)
    return `${file.name}（${rows} 行）`
  }
  return `${file.name}（${formatFileSize(file.size)}）`
}

function handleRemoveUploadedFile(fileId: string): void {
  removeUploadedFile(fileId)
  removeExcelFile(fileId)
}

async function resolveClientAttachment(file: File): Promise<ChatAttachment | undefined> {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.xlsx') || lower.endsWith('.csv')) {
    const summary = await parseAndRegisterExcelFile(file)
    registerUploadedFile(file, summary.fileId)
    const totalRows = summary.sheets.reduce((sum, s) => sum + s.rowCount, 0)
    const sheetDesc = summary.sheets
      .map((s) => `${s.name}（${s.rowCount} 行，${s.colCount} 列）`)
      .join('、')
    message.success(
      `已在本地解析「${summary.name}」（${summary.sheets.length} 个工作表，${totalRows} 行）`
    )
    return {
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      dataUrl: '',
      textContent:
        `已在本地解析为 Excel 文件（fileId: "${summary.fileId}"，工作表：${sheetDesc}）。` +
        '原始行数据未加载进上下文，请使用 inspectExcelSheet / analyzeExcelData / previewExcelRows 工具分析；' +
        '如需在右侧面板预览原文件，可调用 previewFile 工具传入该 fileId。'
    }
  }

  const entry = registerUploadedFile(file)
  // 图片与纯文本交回 UAiComposer 默认读取（保留图片缩略图/dataUrl 与文本抽取），同时已登记可供 previewFile 预览
  if ((entry.kind === 'image' && !lower.endsWith('.svg')) || entry.kind === 'text') {
    return undefined
  }

  message.success(`已加载「${entry.name}」，可要求助手在右侧面板预览`)
  return {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl: '',
    textContent:
      `已上传本地文件（fileId: "${entry.fileId}"，类型：${entry.kind}，大小：${formatFileSize(entry.size)}）。` +
      '如需在右侧面板直接预览此文件，请调用 previewFile 工具传入该 fileId。'
  }
}

function handleAttachmentError(err: Error): void {
  message.error(err.message)
}

const clientSystemPrompt = [
  '当前可用工具均为延迟加载（需先调用 search_tools 搜索，再用 call_tool 执行）。',
  '涉及数学计算、天气、文件操作、文件预览、后台页面、订单/用户查询、汇率换算、UUID、JSON 格式化、目录列表、发送通知、数据库建模或 Excel 数据分析时，请先调用 search_tools 查找并调用对应工具，不要心算或编造结果。',
  '',
  '## 文件预览流程',
  '1. 用户上传的任意文件（PDF / DOCX / OFD / Excel / CSV / 图片 / 视频 / 文本与代码等）均已保留在本地缓存中。',
  '2. 用户希望在右侧面板预览上传的文件时，直接调用 previewFile 工具（可传 fileIds / 文件名，省略则预览全部已上传文件）；不确定文件清单时可先调用 listUploadedFiles。',
  '3. 右侧面板支持多标签栏：同一会话可连续打开文件预览、后台页面、ER 图、统计报告、数据表格等多个面板工具并随时切换。',
  '',
  '## 数据库建模工作流程',
  '1. 需求不明确时，先调用内置 askQuestion 工具追问（1~4 题，单选给出推荐项，模块/字段类用 multiple: true）。',
  '2. 信息足够后先 getTables 了解现状，再逐张 createTable（表名与列名 snake_case 英文、每列必填中文 comment、恰有一个主键且主键列名固定为 id、外键列名用 <关联表名>_id、每表必填中文 module），表落库后用 updateRelationships 写入关系（1-1 / 1-n / n-n）。',
  '3. renderErDiagram 仅在建模刚完成或用户要求查看 ER 图时调用（右侧面板自动打开）；查询/统计用 queryData 在服务端聚合，可视化用 renderStats（labels 与系列名取中文，回复只写一两句摘要）。',
  '4. 删表用 deleteTable（需用户确认）；造演示数据用 insertRows。',
  '5. 用户要求把数据库数据导出 / 下载为 Excel 时，直接调用 exportDbExcel（参数与 queryData 相同，可传 filter / groupBy / aggregations），生成后回复流中会出现下载按钮；不要再用 queryData 把数据拼进文本。',
  '6. 展示长数据 / 明细表格时，直接调用 renderDataTable，把表格数据以纯 JSON（columns + rows）传入并在右侧面板渲染；禁止在回复里输出 Markdown 表格。',
  '',
  '## Excel 数据分析流程（严禁将全量原始数据加载进上下文）',
  '1. 先调用 listExcelFiles 查看已在本地解析的 Excel / CSV 文件清单。',
  '2. 再调用 inspectExcelSheet 获取工作表结构、列类型与数值分布画像（最多 3 行样例）。',
  '3. 统计、筛选、分组、排序与 TopN 一律调用 analyzeExcelData 在本地计算；仅在确需看样例行时调用 previewExcelRows（最多 20 行）。',
  '4. 需要可视化时，可直接把 analyzeExcelData 的统计结果传入 renderStats 在右侧面板展示图表；需要展示长表格 / 明细时调用 renderDataTable 传纯 JSON，不要在回复里拼 Markdown 表格。'
].join('\n')

const clientWelcome = [
  '算一下 128*46，并看看北京天气怎么样',
  '打开后台的用户编辑表单（右侧面板，可拖拽调宽）',
  '在右侧面板预览我上传的文件（支持 PDF / DOCX / OFD / Excel / 图片 / 视频 / 文本）',
  '帮我设计一个博客系统：文章、作者、评论、标签（先问我具体需求）',
  '做一个进销存数据库：商品、供应商、采购单，并渲染 ER 图',
  '分析我加载的 Excel 表格：先看结构，再按大区统计销售额和利润并用图表展示'
]

const sessionTransport = createServerTransport(createFakeSessionAdapter())

const deepseekReasoningLevels = [
  { value: 'high', label: '高' },
  { value: 'max', label: '极致' }
]

const openaiTransport = createOpenAITransport({
  providers: [
    {
      id: 'deepseek',
      label: 'DeepSeek',
      endpoint: '/ai',
      models: [
        {
          id: 'deepseek-flash',
          label: 'deepseek-flash',
          description: '快速通用对话，低延迟高吞吐',
          contextWindow: 1000000,
          reasoningLevels: deepseekReasoningLevels,
          defaultReasoningLevel: 'high'
        }
      ]
    }
  ]
})

const model = ref(openaiTransport.defaultModel)
const reasoningLevel = ref<string>()

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Open-Meteo Geocoding / Forecast 响应的最小形状 */
interface GeocodingResponse {
  results?: {
    name: string
    admin1?: string
    country?: string
    latitude: number
    longitude: number
  }[]
}

interface ForecastResponse {
  current: {
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    weather_code: number
    wind_speed_10m: number
  }
  daily: { temperature_2m_max: number[]; temperature_2m_min: number[] }
}

/** WMO 天气码 → 中文描述 */
function wmoWeatherText(code: number): string {
  if (code === 0) return '晴'
  if (code === 1) return '大部晴'
  if (code === 2) return '局部多云'
  if (code === 3) return '阴'
  if (code === 45 || code === 48) return '雾'
  if (code >= 51 && code <= 55) return '毛毛雨'
  if (code === 56 || code === 57) return '冻毛毛雨'
  if (code >= 61 && code <= 65) return ['小雨', '中雨', '大雨'][code - 61] ?? '雨'
  if (code === 66 || code === 67) return '冻雨'
  if (code >= 71 && code <= 75) return ['小雪', '中雪', '大雪'][code - 71] ?? '雪'
  if (code === 77) return '雪粒'
  if (code >= 80 && code <= 82) return '阵雨'
  if (code === 85 || code === 86) return '阵雪'
  if (code === 95) return '雷暴'
  if (code === 96 || code === 99) return '雷暴伴冰雹'
  return '未知天气'
}

interface WeatherToolResult {
  city: string
  region: string
  weather: string
  code: number
  temperature: number
  feelsLike: number
  low: number
  high: number
  humidity: number
  wind: string
}

const ADMIN_PAGE_TITLES: Record<string, string> = {
  'user-form': '编辑用户信息',
  'sales-chart': '查看销售图表',
  'order-list': '管理订单列表'
}

const clientTools: ChatTool[] = [
  defineTool<{ expression: string }, { expression: string; result: unknown }>({
    name: 'calculate',
    description: '计算数学表达式',
    label: '计算器',
    defer: true,
    parameters: {
      type: 'object',
      properties: { expression: { type: 'string', description: '数学表达式' } },
      required: ['expression']
    },
    execute: ({ expression }) => {
      // 仅演示环境使用
      const result = new Function(`return (${expression})`)()
      return { expression, result }
    }
  }),
  defineTool<{ city: string }, WeatherToolResult>({
    name: 'getWeather',
    description: '查询城市实时天气，结果以天气卡片直接展示给用户，无需再用文字复述',
    label: '查天气',
    defer: true,
    icon: Sun,
    render: WeatherCard,
    // 回复流工具：天气卡片作为消息块直接渲染在回复中，落定后不随步骤行折叠
    renderTo: 'reply',
    // 终结工具：卡片即最终答复，执行成功后不再回灌模型生成额外文字
    terminal: true,
    parameters: {
      type: 'object',
      properties: { city: { type: 'string', description: '城市名' } },
      required: ['city']
    },
    execute: async ({ city }, { signal }) => {
      // 真实数据：Open-Meteo 地理编码 + 实时天气（免费公开 API，无需密钥）
      const geo: GeocodingResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh`,
        { signal }
      ).then((res) => res.json())
      const place = geo.results?.[0]
      if (!place) throw new Error(`未找到城市「${city}」，请换个写法`)

      const forecast: ForecastResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
          '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
          '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1',
        { signal }
      ).then((res) => res.json())

      const { current, daily } = forecast
      return {
        city: place.name,
        region: place.admin1 ?? place.country ?? '',
        weather: wmoWeatherText(current.weather_code),
        code: current.weather_code,
        temperature: Math.round(current.temperature_2m),
        feelsLike: Math.round(current.apparent_temperature),
        low: Math.round(daily.temperature_2m_min[0]!),
        high: Math.round(daily.temperature_2m_max[0]!),
        humidity: current.relative_humidity_2m,
        wind: `${Math.round(current.wind_speed_10m)} km/h`
      }
    }
  }),
  defineTool<{ path: string }, { deleted: string }>({
    name: 'deleteFile',
    description: '删除指定路径的文件',
    label: '删除文件',
    defer: true,
    icon: Delete,
    needsConfirm: true,
    parameters: {
      type: 'object',
      properties: { path: { type: 'string', description: '文件路径' } },
      required: ['path']
    },
    execute: async ({ path }) => {
      // 演示 needsConfirm 确认交互的模拟危险操作
      await sleep(800)
      return { deleted: path }
    }
  }),
  defineTool<{ page: string }, { page: string; opened: boolean }>({
    name: 'openAdminPage',
    description:
      '打开后台系统的某个页面并展示在右侧面板，供用户直接操作。' +
      '可用页面：user-form（用户编辑表单）、sales-chart（销售图表）、order-list（订单列表）',
    label: '打开后台页面',
    defer: true,
    icon: Monitor,
    render: AdminPanel,
    // 面板工具：render 组件渲染在右侧侧边面板，与会话区宽度可拖拽调节。
    // 未指定 panelWidth：打开时默认平分容器宽度（各占一半），也可经 panelWidth 指定默认宽
    renderTo: 'panel',
    // 面板标题按解析后的强类型 args 直接映射「业务对象 + 动作」
    panelTitle: (args) => (args?.page ? (ADMIN_PAGE_TITLES[args.page] ?? '后台页面') : '后台页面'),
    parameters: {
      type: 'object',
      properties: {
        page: {
          type: 'string',
          enum: ['user-form', 'sales-chart', 'order-list'],
          description: '要打开的后台页面标识'
        }
      },
      required: ['page']
    },
    execute: async ({ page }) => {
      // 模拟后台页面加载
      await sleep(600)
      return { page, opened: true }
    }
  }),
  // 以下为 defer: true 延迟加载工具：不占顶层 tools，通过 search_tools + call_tool 按需发现与调用
  defineTool<{ status?: string; limit?: number }, { total: number; orders: unknown[] }>({
    name: 'queryOrders',
    description: '按状态查询订单列表，支持指定返回条数',
    label: '查询订单',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['pending', 'paid', 'shipped', 'refunded'],
          description: '订单状态筛选'
        },
        limit: { type: 'number', description: '最多返回条数，默认 5' }
      }
    },
    execute: async ({ status = 'paid', limit = 5 }) => {
      await sleep(300)
      const all = [
        { id: 'ORD-20261201', customer: '林晓', amount: 1299, status: 'paid' },
        { id: 'ORD-20261202', customer: '周明', amount: 399, status: 'paid' },
        { id: 'ORD-20261203', customer: '陈思', amount: 2580, status: 'shipped' },
        { id: 'ORD-20261204', customer: '吴桐', amount: 199, status: 'pending' },
        { id: 'ORD-20261205', customer: '许诺', amount: 880, status: 'refunded' }
      ]
      const filtered = all.filter((o) => !status || o.status === status).slice(0, limit)
      return { total: filtered.length, orders: filtered }
    }
  }),
  defineTool<{ userId: string }, { id: string; name: string; role: string; email: string }>({
    name: 'lookupUser',
    description: '根据用户 ID 查询用户资料（姓名、角色、邮箱）',
    label: '查询用户',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: { userId: { type: 'string', description: '用户 ID，如 u-1001' } },
      required: ['userId']
    },
    execute: async ({ userId }) => {
      await sleep(200)
      return {
        id: userId,
        name: userId === 'u-1001' ? '林晓' : '示例用户',
        role: '管理员',
        email: `${userId}@example.com`
      }
    }
  }),
  defineTool<
    { amount: number; from: string; to: string },
    { from: string; to: string; amount: number; converted: number; rate: number }
  >({
    name: 'convertCurrency',
    description: '按示例汇率换算货币金额（支持 CNY / USD / EUR / JPY）',
    label: '汇率换算',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: {
        amount: { type: 'number', description: '原始金额' },
        from: { type: 'string', enum: ['CNY', 'USD', 'EUR', 'JPY'], description: '源币种' },
        to: { type: 'string', enum: ['CNY', 'USD', 'EUR', 'JPY'], description: '目标币种' }
      },
      required: ['amount', 'from', 'to']
    },
    execute: ({ amount, from, to }) => {
      const toCny: Record<string, number> = { CNY: 1, USD: 7.2, EUR: 7.8, JPY: 0.048 }
      const rate = (toCny[from] ?? 1) / (toCny[to] ?? 1)
      return {
        from,
        to,
        amount,
        converted: Number((amount * rate).toFixed(2)),
        rate: Number(rate.toFixed(4))
      }
    }
  }),
  defineTool<{ count?: number }, { uuids: string[] }>({
    name: 'generateUuid',
    description: '生成一个或多个随机 UUID v4 字符串',
    label: '生成 UUID',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: { count: { type: 'number', description: '生成数量，默认 1，最多 10' } }
    },
    execute: ({ count = 1 }) => {
      const n = Math.min(10, Math.max(1, Math.floor(count)))
      return { uuids: Array.from({ length: n }, () => crypto.randomUUID()) }
    }
  }),
  defineTool<{ text: string }, { formatted: string; valid: boolean }>({
    name: 'formatJson',
    description: '校验并格式化一段 JSON 字符串',
    label: '格式化 JSON',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: { text: { type: 'string', description: '原始 JSON 字符串' } },
      required: ['text']
    },
    execute: ({ text }) => {
      const parsed = JSON.parse(text)
      return { valid: true, formatted: JSON.stringify(parsed, null, 2) }
    }
  }),
  defineTool<{ path?: string }, { path: string; entries: { name: string; type: string }[] }>({
    name: 'listDirectory',
    description: '列出指定目录下的文件和子目录（演示数据）',
    label: '列出目录',
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: { path: { type: 'string', description: '目录路径，默认 .' } }
    },
    execute: async ({ path = '.' }) => {
      await sleep(200)
      return {
        path,
        entries: [
          { name: 'package.json', type: 'file' },
          { name: 'src', type: 'dir' },
          { name: 'README.md', type: 'file' }
        ]
      }
    }
  }),
  defineTool<
    { userId: string; channel: string; message: string },
    { sent: boolean; userId: string; channel: string }
  >({
    name: 'sendNotification',
    description: '向指定用户发送邮件或站内信通知（需用户确认）',
    label: '发送通知',
    defer: true,
    needsConfirm: true,
    parameters: {
      type: 'object',
      properties: {
        userId: { type: 'string', description: '接收人用户 ID' },
        channel: { type: 'string', enum: ['email', 'inbox'], description: '通知渠道' },
        message: { type: 'string', description: '通知正文' }
      },
      required: ['userId', 'channel', 'message']
    },
    execute: async ({ userId, channel }) => {
      await sleep(400)
      return { sent: true, userId, channel }
    }
  }),
  // 数据库建模工具（全部 defer: true，queryData 标记 omitFromHistory: true）
  ...dbTools,
  // Excel 本地解析与分析工具（全部 defer: true，previewExcelRows / analyzeExcelData 标记 omitFromHistory: true）
  ...excelTools,
  // 本地上传文件预览工具（全部 defer: true，通过 UFileViewer 渲染在右侧面板）
  ...filePreviewTools
  // 提问工具 askQuestion 由 UAiChat 内置自动注入，无需手动创建
]

const activeTransport = computed(() =>
  mode.value === 'session' ? sessionTransport : openaiTransport
)
const activeTools = computed(() => (mode.value === 'session' ? [] : clientTools))
const activeSystemPrompt = computed(() =>
  mode.value === 'session' ? undefined : clientSystemPrompt
)
const activeResolveAttachment = computed(() =>
  mode.value === 'session' ? undefined : resolveClientAttachment
)
const activeWelcome = computed(() => (mode.value === 'session' ? SESSION_WELCOME : clientWelcome))
const activeWelcomeTitle = computed(() =>
  mode.value === 'session' ? '服务端会话模式，想先体验哪项能力？' : '有什么可以帮你？'
)

/** 根据上轮对话内容与工具调用动态生成追问建议（playground 本地模拟异步返回） */
async function getFollowUpSuggestions(messages: ChatMessage[]): Promise<string[]> {
  await new Promise((resolve) => setTimeout(resolve, 150))
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
  const toolNames = new Set(
    lastAssistant?.role === 'assistant'
      ? lastAssistant.parts.filter((p) => p.type === 'tool').map((p) => p.toolCall.name)
      : []
  )
  const text = lastAssistant ? getMessageText(lastAssistant) : ''

  if (mode.value === 'session') {
    const rest = SESSION_WELCOME.filter((item) => !text.includes(item.slice(0, 4)))
    return rest.slice(0, 3)
  }

  if (toolNames.has('previewFile') || /预览/.test(text)) {
    return [
      '打开后台的销售图表（在右侧面板新增第二个标签页）',
      '查看当前全部已上传文件清单',
      '帮我总结这份文件内容的核心要点'
    ]
  }
  if (toolNames.has('analyzeExcelData') || /excel|销售|利润/i.test(text)) {
    return [
      '把各地区销售额和利润做成图表展示',
      '帮我找出利润率最高的 Top 5 记录',
      '总结这份数据里最值得关注的异常点'
    ]
  }
  if (toolNames.has('openAdminPage') || /表单|用户编辑/i.test(text)) {
    return ['帮我补全表单字段校验规则', '把用户列表也加一个筛选条件', '给这个页面补充操作日志记录']
  }
  if (/ER|数据库|表结构|博客|进销存/i.test(text)) {
    return [
      '为这些表补充索引与外键约束建议',
      '生成对应的 SQL 建表语句',
      '补充常见查询场景的 SQL 示例'
    ]
  }
  if (toolNames.has('getWeather') || /天气/i.test(text)) {
    return ['再查一下上海明天的天气', '根据天气给我穿衣和出行建议', '算一下 256 * 18 等于多少']
  }

  return ['进一步展开说明关键细节', '给我一个可以直接落地的示例', '总结刚才回答里的核心结论']
}
</script>

<style scoped>
.ai-chat-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 90px);
  min-height: 0;
}

.ai-chat-page__toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  margin-bottom: 12px;
}

.ai-chat-page__hint {
  font-size: 12px;
  color: var(--u-text-color-second);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai-chat-page__file-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  max-width: 45%;
  overflow-x: auto;
}

.ai-chat-page__chat {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
</style>
