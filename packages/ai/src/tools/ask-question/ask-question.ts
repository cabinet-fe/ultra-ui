import { QuestionFilled } from '@veltra/icons/normal'
import type { Component } from 'vue'

import { parseToolArgs, parseToolResult } from '../../chat/message-helpers'
import type { ChatTool, ChatToolCall, ChatToolMeta } from '../../chat/types'
import type {
  AskQuestionAnswer,
  AskQuestionArgs,
  AskQuestionItem,
  AskQuestionResult
} from './types'

export type {
  AskQuestionAnswer,
  AskQuestionArgs,
  AskQuestionItem,
  AskQuestionOption,
  AskQuestionResult
} from './types'

export interface CreateAskQuestionToolOptions {
  /** 工具名（传给模型），默认 askQuestion */
  name?: string
  description?: string
  /** 工具显示名，默认「提问」 */
  label?: string
  /** 工具图标，默认 QuestionFilled */
  icon?: Component
  /** 自定义渲染组件（可由组件层装配 UAiQuestionCard 渲染器） */
  render?: Component
}

export interface CreateQuestionToolMetaOptions {
  /** 服务端提问工具名（与 tool/call.name 匹配），默认 'askQuestion' */
  name?: string
  /** 工具显示名，默认 '提问' */
  label?: string
  /** 工具图标，默认 QuestionFilled */
  icon?: Component
  /** 自定义渲染组件 */
  render?: Component
  /** 自定义解析工具参数为问题列表（默认兼容 { questions }） */
  parseQuestions?: (toolCall: ChatToolCall) => AskQuestionItem[]
  /** 自定义解析工具结果为回答列表（默认兼容 { answers } 或 AskQuestionAnswer[]） */
  parseAnswers?: (toolCall: ChatToolCall) => AskQuestionAnswer[] | undefined
}

const DEFAULT_DESCRIPTION =
  '当需求不明确或存在歧义时，向用户提问以澄清。一次可提 1-4 个关键问题；' +
  '每个问题可提供简短分类标签（header）、若干预设选项（支持单选或多选），用户可选择选项、跳过或自定义输入。' +
  '如某选项为推荐方案，可在选项 label 末尾标注 `(推荐)` 或 `(Recommended)`。用户作答后再继续生成。'

/** 提问参数 JSON Schema（原样传给模型） */
const QUESTIONS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      description: '问题列表',
      minItems: 1,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          question: { type: 'string', description: '问题文案' },
          header: { type: 'string', description: '简短分类标签（可选，不超过 12 字）' },
          multiple: { type: 'boolean', description: '是否允许多选，默认 false 单选' },
          options: {
            type: 'array',
            description:
              '预设选项；支持纯字符串或 { label, description } 对象，缺省为纯文本题。推荐选项可在 label 中标注 (推荐)',
            items: {
              oneOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    label: { type: 'string', description: '选项文案' },
                    description: { type: 'string', description: '选项补充说明' }
                  },
                  required: ['label']
                }
              ]
            }
          },
          placeholder: { type: 'string', description: '自定义输入占位文案' }
        },
        required: ['question']
      }
    }
  },
  required: ['questions']
}

const SUMMARY_LIMIT = 60

function clipText(text: string, limit: number): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > limit ? `${flat.slice(0, limit)}…` : flat
}

/** 提取提问参数的首题摘要（用于工具折叠头展示） */
export function summarizeAskQuestions(args: Partial<AskQuestionArgs> | undefined): string {
  const questions = args?.questions
  if (!Array.isArray(questions) || !questions.length) return ''
  const first = questions[0]
  if (!first || typeof first !== 'object') return ''
  const raw =
    typeof first.question === 'string' && first.question.trim()
      ? first.question.trim()
      : typeof first.header === 'string' && first.header.trim()
        ? first.header.trim()
        : ''
  if (!raw) return questions.length > 1 ? `共 ${questions.length} 个问题` : ''
  const suffix = questions.length > 1 ? ` 等 ${questions.length} 个问题` : ''
  return clipText(`${raw}${suffix}`, SUMMARY_LIMIT)
}

/** 从工具调用参数解析问题列表 */
export function parseAskQuestionItems(toolCall: ChatToolCall): AskQuestionItem[] {
  const args = parseToolArgs<Partial<AskQuestionArgs>>(toolCall.arguments)
  return Array.isArray(args?.questions) ? args.questions : []
}

function isAnswerItem(item: unknown): item is AskQuestionAnswer {
  return Boolean(
    item && typeof item === 'object' && typeof (item as AskQuestionAnswer).question === 'string'
  )
}

/** 从工具调用结果解析回答列表 */
export function parseAskQuestionAnswers(toolCall: ChatToolCall): AskQuestionAnswer[] | undefined {
  if (toolCall.status !== 'success' || !toolCall.result) return undefined
  const parsed = parseToolResult<Partial<AskQuestionResult> | unknown[]>(toolCall.result)
  if (parsed == null || typeof parsed !== 'object') return undefined
  if (Array.isArray(parsed)) {
    const list = parsed.filter(isAnswerItem)
    return list.length ? list : undefined
  }
  return Array.isArray(parsed.answers) ? parsed.answers : undefined
}

/**
 * 创建纯无头提问工具：通过 `ctx.requestInteraction` 挂起等待用户在 UI 中作答，
 * 提交后结果回灌模型；零 `.vue` 组件依赖，渲染器可通过 `options.render` 装配。
 */
export function createAskQuestionTool(
  options: CreateAskQuestionToolOptions = {}
): ChatTool<AskQuestionArgs, AskQuestionResult> {
  const {
    name = 'askQuestion',
    description = DEFAULT_DESCRIPTION,
    label = '提问',
    icon = QuestionFilled,
    render
  } = options

  return {
    name,
    description,
    parameters: QUESTIONS_SCHEMA,
    icon,
    label,
    render,
    renderTo: 'reply',
    summarize: (args) => summarizeAskQuestions(args),
    async execute(args, ctx) {
      const questions = Array.isArray(args?.questions) ? args.questions : []
      const res = await ctx.requestInteraction<AskQuestionAnswer[]>({
        kind: 'question',
        callId: ctx.toolCall.id,
        payload: { questions, callId: ctx.toolCall.id }
      })

      if (!res.ok) {
        if (ctx.signal.aborted) {
          const error = new Error('Aborted')
          error.name = 'AbortError'
          throw error
        }
        return {
          answers: questions.map(({ question }) => ({ question, answer: '', skipped: true }))
        }
      }

      return { answers: Array.isArray(res.value) ? res.value : [] }
    }
  }
}

/**
 * 创建服务端 Session 模式下的提问工具渲染元信息（`ChatToolMeta`）：
 * 纯无头定义，支持传入自定义 `render`（缺省可由组件层装配默认渲染器）。
 */
export function createQuestionToolMeta(
  options: CreateQuestionToolMetaOptions = {}
): ChatToolMeta<AskQuestionArgs, AskQuestionResult> {
  const { name = 'askQuestion', label = '提问', icon = QuestionFilled, render } = options

  return {
    name,
    label,
    icon,
    render,
    renderTo: 'reply',
    summarize: (args) => summarizeAskQuestions(args)
  }
}
