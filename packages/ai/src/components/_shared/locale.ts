/** `@veltra/ai` 内置交互文案词典 */
export interface AiLocale {
  copy: string
  copied: string
  copyCode: string
  copyTable: string
  copyMath: string
  regenerate: string
  thinking: string
  thoughtProcess: string
  completedSteps: (count: number) => string
  running: string
  approve: string
  reject: string
  submit: string
  skip: string
  scrollToBottom: string
  clearSession: string
  clearConfirm: string
  expandCode: string
  collapseCode: string
  expandAllLines: (count: number) => string
  lineCount: (count: number) => string
  wrapCode: string
  unwrapCode: string
  inputPlaceholder: string
  dropToUpload: string
  uploadAttachment: string
  send: string
  stop: string
  viewPanel: string
  imageLoadFailed: string
  usageTitle: string
  usagePrompt: string
  usageCompletion: string
  usageTotal: string
  usageCacheHit: string
  usageCacheHitRate: string
  usageCacheMiss: string
  usageCacheCreation: string
  usageContextWindow: string
  usageUsed: string
  usageFree: string
}

/** 默认中文词典 */
export const DEFAULT_AI_LOCALE: Readonly<AiLocale> = {
  copy: '复制',
  copied: '已复制',
  copyCode: '复制代码',
  copyTable: '复制 Markdown 表格',
  copyMath: '复制公式',
  regenerate: '重新生成',
  thinking: '思考中',
  thoughtProcess: '思考过程',
  completedSteps: (count) => `已完成 ${count} 个步骤`,
  running: '正在执行',
  approve: '批准',
  reject: '拒绝',
  submit: '提交',
  skip: '跳过',
  scrollToBottom: '回到最新',
  clearSession: '清除会话',
  clearConfirm: '确定清空当前对话吗？',
  expandCode: '展开代码',
  collapseCode: '折叠代码',
  expandAllLines: (count) => `展开全部 ${count} 行`,
  lineCount: (count) => `${count} 行`,
  wrapCode: '自动换行',
  unwrapCode: '取消自动换行',
  inputPlaceholder: '输入消息...',
  dropToUpload: '松开以上传附件',
  uploadAttachment: '上传附件',
  send: '发送',
  stop: '停止生成',
  viewPanel: '查看面板',
  imageLoadFailed: '图片加载失败',
  usageTitle: '上下文用量',
  usagePrompt: '输入',
  usageCompletion: '输出',
  usageTotal: '总计',
  usageCacheHit: '缓存命中',
  usageCacheHitRate: '缓存命中率',
  usageCacheMiss: '缓存未命中',
  usageCacheCreation: '缓存写入',
  usageContextWindow: '上下文窗口',
  usageUsed: '已使用',
  usageFree: '可用'
}

/** 合并自定义文案覆盖与默认词典（忽略显式 undefined 键） */
export function resolveLocale(override?: Partial<AiLocale>): AiLocale {
  if (!override) return { ...DEFAULT_AI_LOCALE }
  const merged: AiLocale = { ...DEFAULT_AI_LOCALE }
  for (const key of Object.keys(override) as (keyof AiLocale)[]) {
    const val = override[key]
    if (val !== undefined) {
      ;(merged as Record<keyof AiLocale, unknown>)[key] = val
    }
  }
  return merged
}
