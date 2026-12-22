import { last } from '@cat-kit/core'

import type {
  ChatAssistantMessage,
  ChatMessage,
  ChatMessageStatus,
  ChatTextPart,
  ChatToolCall,
  ChatUserMessage
} from '../../chat/types'
import type { AiStepItem } from '../../types'
import { isSettledStatus } from '../_shared/tool-call-brief'

/** 回复流中的主线块：正文文本片段或外置 reply 工具卡片 */
export type TurnBlock =
  | { key: string; kind: 'text'; message: ChatAssistantMessage; part: ChatTextPart }
  | { key: string; kind: 'reply'; message: ChatAssistantMessage; toolCall: ChatToolCall }

/** 收拢进已完成过程容器的过程项（思考 / 普通工具 / 中间文本 / 中间 reply 卡片） */
export type TurnProcessItem = AiStepItem | TurnBlock

/** 一段：两次主线回复之间的过程步骤及其后的主线块 */
export interface TurnSegment {
  /** 段稳定 key */
  key: string
  steps: AiStepItem[]
  /** 轮次结束后收拢的完整过程项；仅包含中间文本或中间 reply 时存在 */
  processItems?: TurnProcessItem[]
  /** 主线回复块（按 parts 时间顺序交错） */
  blocks: TurnBlock[]
  /** 本段最后一条带文本正文的助手消息 */
  answerMsg?: ChatAssistantMessage
}

/** 一轮对话：以 user 消息为界，assistant 按有序 parts 切段与收拢 */
export interface ChatTurn {
  /** 轮次 key（取用户消息或首条 assistant 消息 id） */
  key: string
  userMsg?: ChatUserMessage
  segments: TurnSegment[]
  /** 本轮最后一条 assistant 无正文且已终态时的状态/操作载体 */
  tailStatusMsg?: ChatAssistantMessage
  /** 步骤行完成态摘要的终态标注（error / aborted；done 时为 undefined） */
  tailEndStatus?: 'error' | 'aborted'
  /** 末轮是否仍在流式进行中 */
  live: boolean
  /** duration 与 is-last 的承载消息（tailStatusMsg 或最后一条 answerMsg） */
  finalMsg?: ChatAssistantMessage
  /** finalMsg 是否为全局最后一条可见消息且已落定 */
  isLast: boolean
  /** 本轮最终回复纯文本（用于导航预览） */
  answerPreview?: string
}

export interface BuildTurnsOptions {
  running?: boolean
  isReplyTool: (call: ChatToolCall) => boolean
}

const isFinalStatus = (status?: ChatMessageStatus) =>
  status === 'done' || status === 'error' || status === 'aborted'

const hasTextContent = (msg: ChatAssistantMessage) =>
  msg.parts.some((part) => part.type === 'text' && Boolean(part.text))

const isTurnCacheable = (assistants: ChatAssistantMessage[]) =>
  assistants.length > 0 &&
  assistants.every(
    (msg) =>
      isFinalStatus(msg.status) &&
      msg.parts.every(
        (part) =>
          (part.type !== 'reasoning' || !part.streaming) &&
          (part.type !== 'tool' || isSettledStatus(part.toolCall.status))
      )
  )

interface CachedTurnEntry {
  assistants: ChatAssistantMessage[]
  partCounts: number[]
  statuses: ChatMessageStatus[]
  isReplyTool: (call: ChatToolCall) => boolean
  turn: ChatTurn
}

/** 历史已落定轮次缓存（按轮次锚点消息对象弱引用索引，避免流式每 token 重算历史轮次） */
const settledTurnCache = new WeakMap<ChatMessage, CachedTurnEntry>()

function extractAnswerPreview(segments: TurnSegment[]): string | undefined {
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i]!
    const text = seg.blocks
      .filter((b): b is Extract<TurnBlock, { kind: 'text' }> => b.kind === 'text')
      .map((b) => b.part.text)
      .join('')
      .trim()
    if (text) return text
  }
  return undefined
}

function buildSingleTurn(
  raw: { key: string; userMsg?: ChatUserMessage; assistants: ChatAssistantMessage[] },
  isLastTurn: boolean,
  options: BuildTurnsOptions
): ChatTurn {
  const segments: TurnSegment[] = []
  let current: { steps: AiStepItem[]; blocks: TurnBlock[]; answerMsg?: ChatAssistantMessage } = {
    steps: [],
    blocks: []
  }

  const flushSegment = () => {
    if (!current.steps.length && !current.blocks.length) return
    segments.push({
      key: current.steps[0]?.key ?? current.blocks[0]?.key ?? `${raw.key}:seg-${segments.length}`,
      steps: current.steps,
      blocks: current.blocks,
      answerMsg: current.answerMsg
    })
    current = { steps: [], blocks: [] }
  }

  for (const msg of raw.assistants) {
    for (const part of msg.parts) {
      if (part.type === 'reasoning') {
        if (!part.text && !part.streaming) continue
        if (current.blocks.length > 0) flushSegment()
        current.steps.push({ key: part.id, kind: 'reasoning', part, message: msg })
      } else if (part.type === 'tool') {
        if (options.isReplyTool(part.toolCall)) {
          current.blocks.push({
            key: part.toolCall.id,
            kind: 'reply',
            message: msg,
            toolCall: part.toolCall
          })
        } else {
          if (current.blocks.length > 0) flushSegment()
          current.steps.push({
            key: part.toolCall.id,
            kind: 'tool',
            toolCall: part.toolCall,
            message: msg
          })
        }
      } else if (part.type === 'text') {
        if (!part.text) continue
        current.blocks.push({ key: part.id, kind: 'text', message: msg, part })
        current.answerMsg = msg
      }
    }
    if (current.blocks.length > 0) flushSegment()
  }
  flushSegment()

  const lastMsg = last(raw.assistants)
  // 末轮 live 判定：running 或末消息未进终态都算进行中，防断连时行内状态来回翻转
  const live = isLastTurn && Boolean(options.running || (lastMsg && !isFinalStatus(lastMsg.status)))
  // 末条消息无正文且已终态（terminal 工具 / 出错 / 中止）：作为状态行与操作区的载体渲染
  const tailStatusMsg =
    lastMsg && !hasTextContent(lastMsg) && isFinalStatus(lastMsg.status) ? lastMsg : undefined
  const tailEndStatus =
    tailStatusMsg && (tailStatusMsg.status === 'error' || tailStatusMsg.status === 'aborted')
      ? tailStatusMsg.status
      : undefined
  const lastAnswer = segments.findLast((segment) => segment.answerMsg)?.answerMsg
  const finalMsg = tailStatusMsg ?? lastAnswer

  let displaySegments = segments
  if (!live && segments.length > 0) {
    // 轮次结束后确定外层保留的最终回复段：末段有正文/reply 块则留末段；
    // 否则若存在 tailStatusMsg 则全部进过程容器；再否则回退到最后一个有正文答复的段
    const lastSeg = last(segments)!
    const finalSegIndex =
      lastSeg.blocks.length > 0
        ? segments.length - 1
        : tailStatusMsg
          ? -1
          : segments.findLastIndex((s) => Boolean(s.answerMsg))

    const finalSeg = finalSegIndex >= 0 ? segments[finalSegIndex] : undefined
    const finalBlocks = finalSeg ? finalSeg.blocks : []
    const finalAnswerMsg = finalSeg?.answerMsg

    const allProcessItems: TurnProcessItem[] = []
    const allProcessSteps: AiStepItem[] = []
    let hasNonStepProcess = false

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]!
      allProcessItems.push(...seg.steps)
      allProcessSteps.push(...seg.steps)
      if (i !== finalSegIndex && seg.blocks.length > 0) {
        hasNonStepProcess = true
        for (const block of seg.blocks) {
          allProcessItems.push(block)
          if (block.kind === 'reply') {
            allProcessSteps.push({
              key: block.toolCall.id,
              kind: 'tool',
              toolCall: block.toolCall,
              message: block.message
            })
          }
        }
      }
    }

    if (allProcessItems.length === 0 && finalBlocks.length === 0) {
      displaySegments = []
    } else {
      displaySegments = [
        {
          key: hasNonStepProcess
            ? `${raw.key}:process`
            : (allProcessSteps[0]?.key ?? finalBlocks[0]?.key ?? finalAnswerMsg?.id ?? raw.key),
          steps: allProcessSteps,
          processItems: hasNonStepProcess ? allProcessItems : undefined,
          blocks: finalBlocks,
          answerMsg: finalAnswerMsg
        }
      ]
    }
  }

  return {
    key: raw.key,
    userMsg: raw.userMsg,
    segments: displaySegments,
    tailStatusMsg,
    tailEndStatus,
    live,
    finalMsg,
    isLast: isLastTurn && !live && Boolean(finalMsg),
    answerPreview: extractAnswerPreview(displaySegments)
  }
}

/**
 * 将 v3 ChatMessage[] 按 user 边界分组为轮次，按有序 parts 切段并在落定后收拢过程。
 * 历史已落定轮次经 WeakMap 按引用缓存，流式增量期间跳过历史轮次重算。
 */
export function buildTurns(messages: ChatMessage[], options: BuildTurnsOptions): ChatTurn[] {
  const grouped: { key: string; userMsg?: ChatUserMessage; assistants: ChatAssistantMessage[] }[] =
    []

  for (const msg of messages) {
    if (msg.role === 'user') {
      grouped.push({ key: msg.id, userMsg: msg, assistants: [] })
      continue
    }
    const previous = last(grouped)
    // 兼容 assistant 开头的历史会话：归入无用户消息的轮次
    if (previous) previous.assistants.push(msg)
    else grouped.push({ key: msg.id, assistants: [msg] })
  }

  return grouped.map((raw, index) => {
    const isLastTurn = index === grouped.length - 1
    const anchor = raw.userMsg ?? raw.assistants[0]

    if (!isLastTurn && anchor) {
      const cached = settledTurnCache.get(anchor)
      if (
        cached &&
        cached.isReplyTool === options.isReplyTool &&
        cached.assistants.length === raw.assistants.length &&
        cached.assistants.every(
          (m, i) =>
            m === raw.assistants[i] &&
            m.parts.length === cached.partCounts[i] &&
            m.status === cached.statuses[i]
        )
      ) {
        return cached.turn
      }
    }

    const turn = buildSingleTurn(raw, isLastTurn, options)

    if (!isLastTurn && anchor && isTurnCacheable(raw.assistants)) {
      settledTurnCache.set(anchor, {
        assistants: raw.assistants.slice(),
        partCounts: raw.assistants.map((m) => m.parts.length),
        statuses: raw.assistants.map((m) => m.status),
        isReplyTool: options.isReplyTool,
        turn
      })
    }

    return turn
  })
}
